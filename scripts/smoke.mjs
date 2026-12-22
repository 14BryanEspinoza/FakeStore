#!/usr/bin/env node
/**
 * Offline end-to-end smoke suite for the production build.
 *
 * Starts `vite preview` on the built assets, launches headless Chromium, drives
 * the real UI through CDP and intercepts every FakeStore API request with local
 * fixtures so no network access or API quota is required.
 */
import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const REPORT_DIR = path.join(REPO_ROOT, '.smoke');
const REPORT_PATH = path.join(REPORT_DIR, 'report.json');
const FIXTURES_DIR = path.join(REPO_ROOT, 'src', 'lib', '__fixtures__');
const PORT = Number(process.env.SMOKE_PORT ?? 4173);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DEFAULT_VIEWPORT = { width: 1440, height: 900 };
const WAIT_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 50;

const FIRST_TITLE = 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops';
const EXPECTED_TOTAL_PRODUCTS = 20;
const EXPECTED_BACKPACK_RESULTS = 1;
const EXPECTED_ELECTRONICS_RESULTS = 6;

const PLACEHOLDER_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">',
  '<rect width="400" height="400" fill="#e2e8f0"/>',
  '<rect x="96" y="96" width="208" height="208" rx="24" fill="#94a3b8"/>',
  '</svg>',
].join('');

const productsFixture = JSON.parse(readFileSync(path.join(FIXTURES_DIR, 'products.json'), 'utf8'));
const categoriesFixture = JSON.parse(
  readFileSync(path.join(FIXTURES_DIR, 'categories.json'), 'utf8')
);
const productFixture = JSON.parse(readFileSync(path.join(FIXTURES_DIR, 'product.json'), 'utf8'));

const state = {
  cdp: null,
  sessionId: null,
  chrome: null,
  preview: null,
  userDataDir: null,
  apiCounts: { data: {}, images: 0, options: 0 },
  totals: { data: {}, images: 0, intercepted: 0 },
  runtimeIssues: {
    consoleErrors: [],
    consoleWarnings: [],
    logErrors: [],
    logWarnings: [],
    pageExceptions: [],
    badResponses: [],
    networkFailures: [],
    externalRequests: [],
    internalErrors: [],
  },
  scenarios: [],
  audits: { axe: [], ax: [], structure: [] },
  overflow: [],
  currentScenario: null,
};

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function expect(condition, message) {
  if (condition) {
    if (state.currentScenario) state.currentScenario.assertions += 1;
    return;
  }
  throw new Error(message);
}

function normalizeText(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function formatCategory(category) {
  const labels = {
    electronics: 'Electrónica',
    jewelery: 'Joyería',
    "men's clothing": 'Ropa de hombre',
    "women's clothing": 'Ropa de mujer',
  };
  const trimmed = category.trim();
  return labels[trimmed.toLowerCase()] ?? trimmed;
}

function searchProducts(query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [...productsFixture];
  return productsFixture.filter((product) => {
    const haystack = normalizeText(
      `${product.title} ${product.category} ${formatCategory(product.category)}`
    );
    return haystack.includes(normalizedQuery);
  });
}

function verifyFixtureAssumptions() {
  expect(productsFixture.length === EXPECTED_TOTAL_PRODUCTS, 'fixture product count changed');
  expect(
    searchProducts('backpack').length === EXPECTED_BACKPACK_RESULTS,
    'fixture search count changed'
  );
  expect(
    productsFixture.filter((product) => product.category === 'electronics').length ===
      EXPECTED_ELECTRONICS_RESULTS,
    'fixture category count changed'
  );
  expect(
    categoriesFixture.includes('electronics'),
    'fixture categories do not include electronics'
  );
}

function findChrome() {
  const candidates = [];
  for (const envVar of ['CHROME_PATH', 'CHROME_BIN']) {
    if (process.env[envVar]) candidates.push(process.env[envVar]);
  }

  const playwrightRoot =
    process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(homedir(), '.cache', 'ms-playwright');
  if (existsSync(playwrightRoot)) {
    const chromiumDirs = readdirSync(playwrightRoot)
      .filter((entry) => /^chromium-\d+$/.test(entry))
      .sort()
      .reverse();
    for (const dir of chromiumDirs) {
      const base = path.join(playwrightRoot, dir);
      for (const sub of readdirSync(base)) {
        if (sub.startsWith('chrome-linux')) {
          candidates.push(path.join(base, sub, 'chrome'));
        }
      }
    }
  }

  candidates.push(
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/opt/google/chrome/chrome',
    '/opt/google/chrome/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium'
  );

  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error('Chrome/Chromium executable not found. Set CHROME_PATH or install a browser.');
  }
  return found;
}

function terminateChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(killTimer);
      resolve();
    };
    child.once('exit', done);
    const killTimer = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      resolve();
    }, 3000);
    child.kill('SIGTERM');
  });
}

async function startPreview() {
  if (!existsSync(path.join(REPO_ROOT, 'dist', 'index.html'))) {
    throw new Error('dist/index.html not found. Run `pnpm build` before the smoke suite.');
  }
  const viteBin = path.join(REPO_ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!existsSync(viteBin)) {
    throw new Error('Vite is not installed. Run `pnpm install` first.');
  }

  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
    { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk;
  });
  child.stderr.on('data', (chunk) => {
    output += chunk;
  });
  let exited = false;
  child.on('exit', () => {
    exited = true;
  });

  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (exited) throw new Error(`vite preview exited early:\n${output}`);
    try {
      const response = await fetch(BASE_URL, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return child;
    } catch {
      // Server not ready yet.
    }
    await sleep(100);
  }

  await terminateChild(child);
  throw new Error(`Timed out waiting for vite preview:\n${output}`);
}

async function launchChrome(chromePath, userDataDir) {
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    `--user-data-dir=${userDataDir}`,
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--metrics-recording-only',
    '--no-pings',
    `--window-size=${DEFAULT_VIEWPORT.width},${DEFAULT_VIEWPORT.height}`,
    'about:blank',
  ];
  const child = spawn(chromePath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr = `${stderr}${chunk}`.slice(-4000);
  });
  let exitInfo = null;
  child.on('exit', (code, signal) => {
    exitInfo = { code, signal };
  });

  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (exitInfo) {
      throw new Error(
        `Chrome exited early (code ${exitInfo.code}, signal ${exitInfo.signal}):\n${stderr}`
      );
    }
    if (existsSync(portFile)) {
      const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/).filter(Boolean);
      if (lines.length >= 2 && /^\d+$/.test(lines[0]) && lines[1].startsWith('/')) {
        return { child, port: Number(lines[0]), wsPath: lines[1] };
      }
    }
    await sleep(50);
  }

  await terminateChild(child);
  throw new Error(`Timed out waiting for Chrome DevTools port:\n${stderr}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.pageSessionId = null;
    this.ws.addEventListener('message', (event) => this.handleMessage(event));
    this.ws.addEventListener('close', () => {
      for (const [id, pending] of this.pending) {
        this.pending.delete(id);
        pending.reject(new Error(`CDP connection closed while waiting for ${pending.method}`));
      }
    });
  }

  connect() {
    return new Promise((resolve, reject) => {
      const onOpen = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject(new Error('Could not connect to the Chrome DevTools WebSocket.'));
      };
      const cleanup = () => {
        this.ws.removeEventListener('open', onOpen);
        this.ws.removeEventListener('error', onError);
      };
      this.ws.addEventListener('open', onOpen, { once: true });
      this.ws.addEventListener('error', onError, { once: true });
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = (this.nextId += 1);
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, 30_000);
      this.pending.set(id, {
        method,
        resolve: (value) => {
          clearTimeout(timeout);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timeout);
          reject(error);
        },
      });
      const message = { id, method, params };
      if (sessionId) message.sessionId = sessionId;
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        clearTimeout(timeout);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  on(method, handler) {
    const handlers = this.listeners.get(method) ?? new Set();
    handlers.add(handler);
    this.listeners.set(method, handlers);
    return () => {
      handlers.delete(handler);
    };
  }

  waitForEvent(method, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error(`Timed out waiting for CDP event ${method}`));
      }, timeoutMs);
      const off = this.on(method, (params, eventSessionId) => {
        if (this.pageSessionId && eventSessionId && eventSessionId !== this.pageSessionId) return;
        clearTimeout(timer);
        off();
        resolve(params);
      });
    });
  }

  handleMessage(event) {
    let message;
    try {
      message = JSON.parse(String(event.data));
    } catch {
      return;
    }
    if (typeof message.id === 'number') {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) {
        pending.reject(
          new Error(`${pending.method} failed: ${message.error.message} (${message.error.code})`)
        );
      } else {
        pending.resolve(message.result ?? {});
      }
      return;
    }
    if (!message.method) return;
    const handlers = this.listeners.get(message.method);
    if (!handlers) return;
    for (const handler of [...handlers]) {
      try {
        const outcome = handler(message.params ?? {}, message.sessionId);
        if (outcome && typeof outcome.catch === 'function') {
          outcome.catch((error) => {
            state.runtimeIssues.internalErrors.push(
              `${message.method} handler failed: ${error instanceof Error ? error.message : String(error)}`
            );
          });
        }
      } catch (error) {
        state.runtimeIssues.internalErrors.push(
          `${message.method} handler failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // Connection already closed.
    }
  }
}

function getCdp() {
  if (!state.cdp || !state.sessionId) throw new Error('CDP session is not ready');
  return state.cdp;
}

async function sendCdp(method, params = {}) {
  return getCdp().send(method, params, state.sessionId);
}

async function evalValue(expression) {
  const result = await sendCdp('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) {
    const details = result.exceptionDetails;
    const description = details.exception?.description ?? details.text ?? 'unknown error';
    throw new Error(`Page evaluation failed: ${description}`);
  }
  return result.result?.value;
}

async function waitFor(expression, description, timeoutMs = WAIT_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await evalValue(expression);
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  const suffix = lastError ? ` (last error: ${lastError.message})` : '';
  throw new Error(`Timed out waiting for ${description}${suffix}`);
}

function apiPathFor(url) {
  return url.pathname;
}

function jsonResponse(value, status = 200) {
  return {
    status,
    contentType: 'application/json',
    body: Buffer.from(JSON.stringify(value)),
  };
}

function apiFixtureResponse(url) {
  const pathname = apiPathFor(url);
  if (pathname === '/products') return jsonResponse(productsFixture);
  if (pathname === '/products/categories') return jsonResponse(categoriesFixture);

  const productMatch = /^\/products\/(\d+)$/.exec(pathname);
  if (productMatch) {
    const id = Number(productMatch[1]);
    if (id === 1) return jsonResponse(productFixture);
    if (id === 999) return { status: 200, contentType: 'application/json', body: Buffer.alloc(0) };
    return jsonResponse({ message: 'not found' }, 404);
  }

  if (pathname.startsWith('/products/category/')) {
    const category = decodeURIComponent(pathname.slice('/products/category/'.length));
    return jsonResponse(productsFixture.filter((product) => product.category === category));
  }

  return jsonResponse({ message: 'not found' }, 404);
}

async function fulfill(requestId, { status, contentType, body }) {
  const headers = [
    { name: 'Content-Type', value: contentType },
    { name: 'Access-Control-Allow-Origin', value: '*' },
    { name: 'Cache-Control', value: 'no-store' },
  ];
  const params = { requestId, responseCode: status, responseHeaders: headers };
  if (body && body.length > 0) params.body = body.toString('base64');
  await sendCdp('Fetch.fulfillRequest', params);
}

function isCancelledInterceptionError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return /Invalid InterceptionId|Invalid requestId|No resource with given identifier|Session closed/i.test(
    message
  );
}

async function handleFetchPaused(params) {
  const requestId = params.requestId;
  try {
    const url = new URL(params.request.url);
    if (params.request.method === 'OPTIONS') {
      state.apiCounts.options += 1;
      await sendCdp('Fetch.fulfillRequest', {
        requestId,
        responseCode: 204,
        responseHeaders: [
          { name: 'Access-Control-Allow-Origin', value: '*' },
          { name: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS' },
          { name: 'Access-Control-Allow-Headers', value: 'Accept, Content-Type' },
        ],
      });
      return;
    }

    if (url.pathname.startsWith('/img/')) {
      state.apiCounts.images += 1;
      state.totals.images += 1;
      state.totals.intercepted += 1;
      await fulfill(requestId, {
        status: 200,
        contentType: 'image/svg+xml',
        body: Buffer.from(PLACEHOLDER_SVG),
      });
      return;
    }

    const pathname = apiPathFor(url);
    state.apiCounts.data[pathname] = (state.apiCounts.data[pathname] ?? 0) + 1;
    state.totals.data[pathname] = (state.totals.data[pathname] ?? 0) + 1;
    state.totals.intercepted += 1;
    const response = apiFixtureResponse(url);
    await fulfill(requestId, response);
  } catch (error) {
    if (isCancelledInterceptionError(error)) {
      // The page navigated or unmounted while the request was paused; Chrome
      // already discarded the interception and there is nothing left to fulfill.
      return;
    }
    state.runtimeIssues.internalErrors.push(
      `Interception failed for ${params.request.url}: ${error instanceof Error ? error.message : String(error)}`
    );
    try {
      await sendCdp('Fetch.failRequest', { requestId, errorReason: 'Failed' });
    } catch {
      // Request may already be gone.
    }
  }
}

function handleRequestWillBeSent(params) {
  let url;
  try {
    url = new URL(params.request.url);
  } catch {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  const previewHost = `127.0.0.1:${PORT}`;
  if (url.host === previewHost) return;
  if (url.hostname === 'fakestoreapi.com') return;
  if (state.runtimeIssues.externalRequests.length < 20) {
    state.runtimeIssues.externalRequests.push(url.href);
  }
}

function handleResponseReceived(params) {
  const { response } = params;
  if (response.status >= 400) {
    state.runtimeIssues.badResponses.push({ status: response.status, url: response.url });
  }
}

function handleLoadingFailed(params) {
  const errorText = params.errorText ?? '';
  if (params.canceled || errorText.includes('ERR_ABORTED')) return;
  state.runtimeIssues.networkFailures.push({ errorText, type: params.type });
}

function registerRuntimeListeners(cdp) {
  cdp.on('Fetch.requestPaused', (params) => handleFetchPaused(params));
  cdp.on('Network.requestWillBeSent', (params) => handleRequestWillBeSent(params));
  cdp.on('Network.responseReceived', (params) => handleResponseReceived(params));
  cdp.on('Network.loadingFailed', (params) => handleLoadingFailed(params));

  cdp.on('Runtime.consoleAPICalled', (params) => {
    const text = (params.args ?? [])
      .map((arg) => arg.value ?? arg.description ?? arg.unserializableValue ?? arg.type)
      .join(' ');
    if (params.type === 'error') state.runtimeIssues.consoleErrors.push(text);
    if (params.type === 'warning') state.runtimeIssues.consoleWarnings.push(text);
  });

  cdp.on('Runtime.exceptionThrown', (params) => {
    const details = params.exceptionDetails ?? {};
    const text = details.exception?.description ?? details.text ?? 'Unknown page exception';
    state.runtimeIssues.pageExceptions.push(text);
  });

  cdp.on('Log.entryAdded', (params) => {
    const entry = params.entry ?? {};
    const text = `[${entry.source ?? 'unknown'}] ${entry.text ?? ''}`;
    if (entry.level === 'error') state.runtimeIssues.logErrors.push(text);
    if (entry.level === 'warning') state.runtimeIssues.logWarnings.push(text);
  });
}

async function setupPage(cdp) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  state.sessionId = sessionId;
  cdp.pageSessionId = sessionId;
  registerRuntimeListeners(cdp);

  await Promise.all([
    sendCdp('Page.enable'),
    sendCdp('Runtime.enable'),
    sendCdp('Log.enable'),
    sendCdp('Network.enable'),
    sendCdp('Accessibility.enable'),
  ]);
  await sendCdp('Fetch.enable', {
    patterns: [{ urlPattern: 'https://fakestoreapi.com/*', requestStage: 'Request' }],
  });
  const axeSource = readFileSync(
    path.join(REPO_ROOT, 'node_modules', 'axe-core', 'axe.min.js'),
    'utf8'
  );
  await sendCdp('Page.addScriptToEvaluateOnNewDocument', { source: axeSource });
  await sendCdp('Emulation.setDeviceMetricsOverride', {
    ...DEFAULT_VIEWPORT,
    deviceScaleFactor: 1,
    mobile: false,
  });
}

async function waitForLoadEvent() {
  return getCdp().waitForEvent('Page.loadEventFired');
}

async function navigate(pathname) {
  const loaded = waitForLoadEvent();
  const result = await sendCdp('Page.navigate', { url: `${BASE_URL}${pathname}` });
  if (result.errorText) {
    throw new Error(`Navigation to ${pathname} failed: ${result.errorText}`);
  }
  await loaded;
  await waitFor(`document.readyState === 'complete'`, `document ready on ${pathname}`);
  await waitFor(`Boolean(document.querySelector('#main-content'))`, `app mounted on ${pathname}`);
}

async function reloadPage() {
  const loaded = waitForLoadEvent();
  await sendCdp('Page.reload', { ignoreCache: true });
  await loaded;
  await waitFor(`document.readyState === 'complete'`, 'document ready after reload');
  await waitFor(`Boolean(document.querySelector('#main-content'))`, 'app mounted after reload');
}

async function resetApp(pathname = '/') {
  const onOrigin = await evalValue(`location.origin === ${JSON.stringify(BASE_URL)}`).catch(
    () => false
  );
  let current = null;
  if (onOrigin) {
    await evalValue('localStorage.clear()').catch(() => {});
    current = await evalValue('location.pathname + location.search').catch(() => null);
  }
  if (current === pathname) {
    await reloadPage();
  } else {
    await navigate(pathname);
  }
}

function resetScenarioCounters() {
  state.apiCounts = { data: {}, images: 0, options: 0 };
}

function snapshotApiCounts() {
  return {
    data: { ...state.apiCounts.data },
    images: state.apiCounts.images,
    options: state.apiCounts.options,
  };
}

function expectDataRequests(expected) {
  const actual = state.apiCounts.data;
  const sorted = (value) =>
    Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
  expect(
    JSON.stringify(sorted(actual)) === JSON.stringify(sorted(expected)),
    `expected API data requests ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

async function setViewport(width, height) {
  await sendCdp('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await waitFor(
    `window.innerWidth === ${width} && window.innerHeight === ${height}`,
    `viewport ${width}x${height}`
  );
}

async function waitCatalogLoaded() {
  const countLabel =
    EXPECTED_TOTAL_PRODUCTS === 1 ? '1 producto' : `${EXPECTED_TOTAL_PRODUCTS} productos`;
  await waitFor(
    `document.querySelectorAll('#products article').length === ${EXPECTED_TOTAL_PRODUCTS} && document.querySelector('#products [role="status"]')?.textContent.trim() === ${JSON.stringify(
      countLabel
    )}`,
    'catalog products loaded'
  );
  await waitFor(
    `Array.from(document.querySelectorAll('aside[aria-label="Categorías"] button')).some((button) => button.textContent.trim() === 'Todas')`,
    'catalog categories loaded'
  );
}

async function waitCatalogResults(expectedCount) {
  const label = expectedCount === 1 ? '1 producto' : `${expectedCount} productos`;
  await waitFor(
    `document.querySelectorAll('#products article').length === ${expectedCount} && document.querySelector('#products [role="status"]')?.textContent.trim() === ${JSON.stringify(
      label
    )}`,
    `catalog filtered to ${expectedCount} products`
  );
}

async function waitForUrl(expectedUrl) {
  await waitFor(
    `location.pathname + location.search === ${JSON.stringify(expectedUrl)}`,
    `URL ${expectedUrl}`
  );
}

async function waitDetailLoaded(title = productFixture.title) {
  await waitFor(
    `document.querySelector('main article h1')?.textContent.trim() === ${JSON.stringify(title)}`,
    `product detail "${title}"`
  );
}

async function waitContactLoaded() {
  await waitFor(
    `document.querySelector('main h1')?.textContent.trim() === 'Contacto'`,
    'contact page loaded'
  );
}

async function clickControl(match) {
  const clicked = await evalValue(`(() => {
    const match = ${JSON.stringify(match)};
    const controls = Array.from(document.querySelectorAll('button, a[href], input[type="submit"]'));
    const target = controls.find((element) => {
      const label = element.getAttribute('aria-label');
      const content = (element.textContent ?? '').replace(/\\s+/g, ' ').trim();
      if (match.ariaLabel !== undefined) return label === match.ariaLabel;
      if (match.text !== undefined) return content === match.text;
      if (match.textIncludes !== undefined) return content.includes(match.textIncludes);
      return false;
    });
    if (!target) return false;
    if (target instanceof HTMLElement) target.focus();
    target.click();
    return true;
  })()`);
  expect(clicked, `control not found: ${JSON.stringify(match)}`);
}

async function setInput(selector, value) {
  const updated = await evalValue(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return false;
    const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
    if (!setter) return false;
    setter.call(element, ${JSON.stringify(value)});
    element.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  expect(updated, `input not found: ${selector}`);
}

async function pressEscape() {
  await evalValue(
    `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))`
  );
}

async function checkStructure(label) {
  const info = await evalValue(`(() => {
    const isVisible = (element) => element.getClientRects().length > 0;
    const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
      .filter(isVisible)
      .map((element) => ({
        level: Number(element.tagName.slice(1)),
        text: element.textContent.replace(/\\s+/g, ' ').trim().slice(0, 80),
      }));
    const h1s = headings.filter((heading) => heading.level === 1);
    const skips = [];
    for (let index = 1; index < headings.length; index += 1) {
      if (headings[index].level > headings[index - 1].level + 1) {
        skips.push({ from: headings[index - 1], to: headings[index] });
      }
    }
    return {
      lang: document.documentElement.lang,
      title: document.title,
      h1s,
      skips,
      landmarkCounts: {
        header: document.querySelectorAll('#root header').length,
        main: document.querySelectorAll('main').length,
        footer: document.querySelectorAll('#root footer').length,
      },
    };
  })()`);
  state.audits.structure.push({ label, ...info });
  expect(info.lang === 'es', `${label}: html lang is "${info.lang}", expected "es"`);
  expect(info.title.includes('FakeStore'), `${label}: unexpected document title "${info.title}"`);
  expect(
    info.h1s.length === 1,
    `${label}: expected exactly one visible h1, found ${info.h1s.length} (${JSON.stringify(info.h1s)})`
  );
  expect(info.skips.length === 0, `${label}: skipped heading levels ${JSON.stringify(info.skips)}`);
  expect(info.landmarkCounts.header >= 1, `${label}: missing header landmark`);
  expect(info.landmarkCounts.main === 1, `${label}: expected one main landmark`);
  expect(info.landmarkCounts.footer >= 1, `${label}: missing footer landmark`);
  return info;
}

const INTERACTIVE_AX_ROLES = new Set([
  'button',
  'link',
  'textbox',
  'searchbox',
  'checkbox',
  'radio',
  'combobox',
  'switch',
  'slider',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'spinbutton',
  'tab',
]);

async function checkAxTree(label) {
  const { nodes } = await sendCdp('Accessibility.getFullAXTree');
  const landmarks = { banner: 0, main: 0, contentinfo: 0, navigation: 0 };
  const interactive = [];
  for (const node of nodes) {
    if (node.ignored) continue;
    const role = node.role?.value ?? '';
    if (Object.hasOwn(landmarks, role)) landmarks[role] += 1;
    if (INTERACTIVE_AX_ROLES.has(role)) {
      interactive.push({
        role,
        name: (node.name?.value ?? '').replace(/\s+/g, ' ').trim(),
      });
    }
  }
  const unnamed = interactive.filter((item) => item.name === '');
  state.audits.ax.push({
    label,
    interactiveCount: interactive.length,
    unnamed,
    landmarks,
  });
  expect(
    unnamed.length === 0,
    `${label}: interactive AX nodes without a name: ${JSON.stringify(unnamed)}`
  );
  expect(landmarks.main === 1, `${label}: expected one main landmark, found ${landmarks.main}`);
  expect(
    landmarks.contentinfo === 1,
    `${label}: expected one contentinfo landmark, found ${landmarks.contentinfo}`
  );
  expect(landmarks.navigation >= 1, `${label}: expected at least one navigation landmark`);
  return { interactiveCount: interactive.length, landmarks };
}

async function runAxe(label, theme) {
  const result = await evalValue(`(async () => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    const freeze = document.createElement('style');
    freeze.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }';
    document.head.appendChild(freeze);
    root.dataset.theme = ${JSON.stringify(theme)};
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    try {
      const results = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        },
        resultTypes: ['violations', 'incomplete'],
      });
      return {
        violations: results.violations.map((item) => ({
          id: item.id,
          impact: item.impact ?? null,
          nodes: item.nodes.length,
          targets: item.nodes.slice(0, 3).map((node) => node.target.join(' ')),
        })),
        incomplete: results.incomplete.map((item) => ({
          id: item.id,
          nodes: item.nodes.length,
        })),
      };
    } finally {
      if (previous === undefined) root.removeAttribute('data-theme');
      else root.dataset.theme = previous;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      freeze.remove();
    }
  })()`);

  const entry = {
    label: `${label} [${theme}]`,
    theme,
    violations: result.violations,
    incomplete: result.incomplete,
  };
  state.audits.axe.push(entry);
  expect(
    result.violations.length === 0,
    `${entry.label}: axe violations ${JSON.stringify(result.violations)}`
  );
  return entry;
}

async function auditState(label, options = {}) {
  const themes = options.themes ?? ['light', 'dark'];
  await checkStructure(label);
  await checkAxTree(label);
  for (const theme of themes) {
    await runAxe(label, theme);
  }
}

async function runScenario(name, fn) {
  const entry = { name, passed: false, assertions: 0, durationMs: 0, api: null };
  state.scenarios.push(entry);
  state.currentScenario = entry;
  resetScenarioCounters();
  const started = Date.now();
  try {
    await fn();
    entry.passed = true;
    console.log(`✔ ${name}`);
  } catch (error) {
    entry.error = error instanceof Error ? error.message : String(error);
    console.log(`✘ ${name}: ${entry.error}`);
  } finally {
    entry.durationMs = Date.now() - started;
    entry.api = snapshotApiCounts();
    state.currentScenario = null;
  }
}

async function catalogScenario() {
  await resetApp('/');
  await waitCatalogLoaded();
  expectDataRequests({ '/products': 1, '/products/categories': 1 });

  const summary = await evalValue(`(() => {
    const articles = Array.from(document.querySelectorAll('#products article'));
    const firstImage = articles[0]?.querySelector('img');
    const heroLink = document.querySelector('a[href="#products"]');
    return {
      articleCount: articles.length,
      heading: document.querySelector('main h1')?.textContent.trim() ?? null,
      searchLabel: document.querySelector('label[for="product-search"]')?.textContent.trim() ?? null,
      categoryButtons: Array.from(
        document.querySelectorAll('aside[aria-label="Categorías"] button')
      ).map((button) => ({
        text: button.textContent.trim(),
        pressed: button.getAttribute('aria-pressed'),
      })),
      firstImage: firstImage
        ? {
            alt: firstImage.alt,
            loading: firstImage.getAttribute('loading'),
            width: firstImage.getAttribute('width'),
            height: firstImage.getAttribute('height'),
            square: firstImage.className.includes('aspect-square'),
          }
        : null,
      heroLinkText: heroLink?.textContent.trim() ?? null,
    };
  })()`);

  expect(summary.articleCount === EXPECTED_TOTAL_PRODUCTS, `expected 20 products`);
  expect(summary.heading === 'FakeStore', `expected hero h1 FakeStore, got ${summary.heading}`);
  expect(summary.searchLabel === 'Buscar productos', 'search input must be labelled');
  expect(summary.categoryButtons.length === 5, 'expected "Todas" plus 4 category buttons');
  expect(
    summary.categoryButtons[0].text === 'Todas' && summary.categoryButtons[0].pressed === 'true',
    'expected "Todas" to be the active category by default'
  );
  expect(
    summary.firstImage?.alt === FIRST_TITLE &&
      summary.firstImage.loading === 'lazy' &&
      summary.firstImage.width === '400' &&
      summary.firstImage.height === '400' &&
      summary.firstImage.square === true,
    `unexpected product image attributes: ${JSON.stringify(summary.firstImage)}`
  );
  expect(summary.heroLinkText === 'Explorar productos', 'hero CTA must point to products');

  await auditState('catalog: home', { themes: ['light', 'dark'] });
}

async function assetsScenario() {
  await resetApp('/');
  await waitCatalogLoaded();

  const info = await evalValue(`(async () => {
    await document.fonts.ready;
    const resourceNames = performance.getEntriesByType('resource').map((entry) => entry.name);
    const scripts = Array.from(document.querySelectorAll('script[src]')).map(
      (script) => new URL(script.src).pathname
    );
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(
      (link) => new URL(link.href).pathname
    );
    const externalFontLinks = Array.from(document.querySelectorAll('link[href]'))
      .map((link) => link.href)
      .filter((href) => /fonts\\.(googleapis|gstatic)\\.com/.test(href));
    return {
      resourceNames,
      scripts,
      styles,
      externalFontLinks,
      h1Font: getComputedStyle(document.querySelector('main h1')).fontFamily,
      bodyFont: getComputedStyle(document.body).fontFamily,
      fontLoaded: document.fonts.check('16px Electrolize'),
    };
  })()`);

  const fontResources = info.resourceNames.filter((name) => name.endsWith('.woff2'));
  expect(fontResources.length >= 1, 'expected a locally served woff2 font request');
  expect(
    fontResources.every((name) => name.startsWith(`${BASE_URL}/assets/`)),
    `expected font to be served from local assets, got ${JSON.stringify(fontResources)}`
  );
  expect(info.fontLoaded, 'expected the local Electrolize font to be loaded');
  expect(info.h1Font.includes('Electrolize'), `expected display font, got ${info.h1Font}`);
  expect(info.bodyFont.includes('system-ui'), `expected system sans stack, got ${info.bodyFont}`);
  expect(
    info.externalFontLinks.length === 0,
    `external font links are not allowed: ${JSON.stringify(info.externalFontLinks)}`
  );
  expect(
    info.scripts.length === 1 && /\/assets\/index-[A-Za-z0-9_-]+\.js$/.test(info.scripts[0]),
    `expected one hashed script asset, got ${JSON.stringify(info.scripts)}`
  );
  expect(
    info.styles.length === 1 && /\/assets\/index-[A-Za-z0-9_-]+\.css$/.test(info.styles[0]),
    `expected one hashed stylesheet asset, got ${JSON.stringify(info.styles)}`
  );

  const assetResponse = await fetch(`${BASE_URL}${info.scripts[0]}`);
  expect(assetResponse.status === 200, `expected asset 200, got ${assetResponse.status}`);
  const etag = assetResponse.headers.get('etag');
  expect(Boolean(etag), 'preview should expose an ETag for hashed assets');
  const revalidated = await fetch(`${BASE_URL}${info.scripts[0]}`, {
    headers: { 'If-None-Match': etag },
  });
  expect(
    revalidated.status === 304,
    `expected 304 for conditional asset request, got ${revalidated.status}`
  );
  expectDataRequests({ '/products': 1, '/products/categories': 1 });
}

async function searchScenario() {
  await resetApp('/');
  await waitCatalogLoaded();

  await setInput('#product-search', 'backpack');
  await waitForUrl('/?q=backpack');
  await waitCatalogResults(EXPECTED_BACKPACK_RESULTS);

  const clearButton = await evalValue(`(() => {
    const button = document.querySelector('button[aria-label="Limpiar búsqueda"]');
    if (!button) return null;
    const rect = button.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  })()`);
  expect(clearButton !== null, 'clear search button should appear when query is present');
  expect(
    clearButton.width >= 44 && clearButton.height >= 44,
    `clear search button must be at least 44px, got ${JSON.stringify(clearButton)}`
  );

  const searchValue = await evalValue(`document.querySelector('#product-search')?.value ?? null`);
  expect(searchValue === 'backpack', `expected search input value backpack, got ${searchValue}`);
  const searchResultTitle = await evalValue(
    `document.querySelector('#products article h3')?.textContent.trim() ?? null`
  );
  expect(searchResultTitle === FIRST_TITLE, `expected backpack product, got ${searchResultTitle}`);

  await checkStructure('catalog: search results');
  await checkAxTree('catalog: search results');

  await clickControl({ ariaLabel: 'Limpiar búsqueda' });
  await waitForUrl('/');
  await waitCatalogLoaded();
  expectDataRequests({ '/products': 1, '/products/categories': 1 });
}

async function filterScenario() {
  await resetApp('/');
  await waitCatalogLoaded();

  await clickControl({ text: 'Electrónica' });
  await waitForUrl('/?category=electronics');
  await waitCatalogResults(EXPECTED_ELECTRONICS_RESULTS);

  const pressedState = await evalValue(`(() => {
    const button = Array.from(document.querySelectorAll('aside[aria-label="Categorías"] button')).find(
      (item) => item.textContent.trim() === 'Electrónica'
    );
    return button?.getAttribute('aria-pressed') ?? null;
  })()`);
  expect(pressedState === 'true', `expected Electrónica aria-pressed=true, got ${pressedState}`);

  const categoriesVisible = await evalValue(`(() => {
    const cards = Array.from(document.querySelectorAll('#products article'));
    return cards.every((card) => card.textContent.includes('Electrónica'));
  })()`);
  expect(categoriesVisible, 'all filtered cards must belong to Electrónica');

  await checkStructure('catalog: category filter');
  await checkAxTree('catalog: category filter');

  await clickControl({ text: 'Electrónica' });
  await waitForUrl('/');
  await waitCatalogLoaded();
  expectDataRequests({ '/products': 1, '/products/categories': 1 });
}

async function detailScenario() {
  await resetApp('/products/1');
  await waitDetailLoaded();
  expectDataRequests({ '/products/1': 1 });

  const detail = await evalValue(`(() => {
    const article = document.querySelector('main article');
    const image = article?.querySelector('img');
    return {
      title: article?.querySelector('h1')?.textContent.trim() ?? null,
      text: article?.textContent ?? '',
      hasBackLink: Array.from(document.querySelectorAll('main a')).some((link) =>
        link.textContent.includes('Volver a productos')
      ),
      image: image
        ? {
            alt: image.alt,
            width: image.getAttribute('width'),
            height: image.getAttribute('height'),
            square: image.className.includes('aspect-square'),
            contained: image.className.includes('object-contain'),
            fetchPriority: image.getAttribute('fetchpriority'),
          }
        : null,
    };
  })()`);

  expect(detail.title === FIRST_TITLE, `unexpected detail title ${detail.title}`);
  expect(detail.text.includes('$109.95'), 'detail must show the product price $109.95');
  expect(detail.text.includes(productFixture.description), 'detail must show the description');
  expect(detail.hasBackLink, 'detail must link back to products');
  expect(
    detail.image?.alt === FIRST_TITLE &&
      detail.image.width === '600' &&
      detail.image.height === '600' &&
      detail.image.square === true &&
      detail.image.contained === true &&
      detail.image.fetchPriority === 'high',
    `unexpected detail image attributes: ${JSON.stringify(detail.image)}`
  );

  await auditState('detail: product', { themes: ['light', 'dark'] });
}

async function cartScenario() {
  await resetApp('/products/1');
  await waitDetailLoaded();
  expectDataRequests({ '/products/1': 1 });

  await clickControl({ text: 'Agregar al carrito' });
  await waitFor(
    `Boolean(document.querySelector('button[aria-label="Carrito: 1 producto"]'))`,
    'cart badge to show one product'
  );

  await clickControl({ ariaLabel: 'Carrito: 1 producto' });
  await waitFor(
    `document.querySelector('[role="dialog"]') !== null && document.getElementById('cart-title')?.textContent.trim() === 'Tu carrito'`,
    'cart dialog open'
  );
  await waitFor(
    `document.querySelector('[role="dialog"]')?.contains(document.activeElement) === true`,
    'focus inside cart dialog'
  );
  const dialogOpen = await evalValue(`(() => {
    const dialog = document.querySelector('[role="dialog"]');
    return {
      title: dialog ? document.getElementById('cart-title')?.textContent.trim() : null,
      modal: dialog?.getAttribute('aria-modal') ?? null,
      text: dialog?.textContent ?? '',
    };
  })()`);
  expect(dialogOpen.title === 'Tu carrito', 'cart dialog title should be "Tu carrito"');
  expect(dialogOpen.modal === 'true', 'cart dialog should be aria-modal');
  expect(dialogOpen.text.includes(FIRST_TITLE), 'cart dialog must list the added product');

  await auditState('cart: item', { themes: ['light', 'dark'] });

  await pressEscape();
  await waitFor(`!document.querySelector('[role="dialog"]')`, 'cart dialog closed with Escape');
  await waitFor(
    `document.activeElement?.getAttribute('aria-label') === 'Carrito: 1 producto'`,
    'focus returns to cart trigger'
  );

  await clickControl({ ariaLabel: 'Carrito: 1 producto' });
  await waitFor(
    `document.getElementById('cart-title')?.textContent.trim() === 'Tu carrito'`,
    'cart dialog reopened'
  );
  await clickControl({ ariaLabel: `Aumentar cantidad de ${FIRST_TITLE}` });
  await waitFor(
    `document.querySelector('[role="dialog"]')?.textContent.includes('$219.90') === true && Boolean(document.querySelector('button[aria-label="Carrito: 2 productos"]'))`,
    'cart quantity increased to two'
  );

  await clickControl({ text: 'Finalizar compra' });
  await waitFor(
    `document.getElementById('cart-title')?.textContent.trim() === 'Confirmar compra'`,
    'checkout stage'
  );
  const checkout = await evalValue(`(() => {
    const dialog = document.querySelector('[role="dialog"]');
    return {
      text: dialog?.textContent ?? '',
      focusedHeading: document.activeElement?.id === 'cart-title',
    };
  })()`);
  expect(checkout.text.includes('$219.90'), 'checkout must show total $219.90');
  expect(checkout.text.includes('2 × $109.95'), 'checkout must show quantity and unit price');
  expect(checkout.focusedHeading, 'focus should move to the stage heading');

  await auditState('cart: checkout', { themes: ['light', 'dark'] });

  await clickControl({ text: 'Confirmar compra' });
  await waitFor(
    `document.getElementById('cart-title')?.textContent.trim() === 'Compra confirmada'`,
    'confirmation stage'
  );
  const confirmed = await evalValue(`(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const status = dialog?.querySelector('[role="status"]')?.textContent.replace(/\\s+/g, ' ').trim() ?? '';
    return {
      status,
      cartLabel: document.querySelector('button[aria-label^="Carrito:"]')?.getAttribute('aria-label') ?? null,
    };
  })()`);
  expect(
    confirmed.status.includes('Compra simulada confirmada por $219.90 (2 productos)'),
    `unexpected confirmation status: ${confirmed.status}`
  );
  expect(
    confirmed.cartLabel === 'Carrito: 0 productos',
    `cart should be empty after checkout, got ${confirmed.cartLabel}`
  );

  await auditState('cart: confirmed', { themes: ['light', 'dark'] });

  await clickControl({ text: 'Cerrar' });
  await waitFor(
    `!document.querySelector('[role="dialog"]')`,
    'cart dialog closed after confirmation'
  );
  await waitFor(
    `document.activeElement?.getAttribute('aria-label') === 'Carrito: 0 productos'`,
    'focus returns to cart trigger after confirmation'
  );

  await clickControl({ ariaLabel: 'Carrito: 0 productos' });
  await waitFor(
    `document.getElementById('cart-title')?.textContent.trim() === 'Tu carrito' && document.querySelector('[role="dialog"]')?.textContent.includes('Tu carrito está vacío') === true`,
    'empty cart dialog'
  );

  await auditState('cart: empty', { themes: ['light', 'dark'] });

  await pressEscape();
  await waitFor(`!document.querySelector('[role="dialog"]')`, 'empty cart dialog closed');
  expectDataRequests({ '/products/1': 1 });
}

async function profileScenario() {
  await resetApp('/contact');
  await waitContactLoaded();
  expectDataRequests({});

  await clickControl({ ariaLabel: 'Abrir perfil' });
  await waitFor(
    `document.querySelector('[role="dialog"]')?.contains(document.activeElement) === true && document.getElementById('profile-title')?.textContent.trim() === 'Invitado'`,
    'profile dialog open'
  );
  await auditState('profile: view', { themes: ['light', 'dark'] });

  await clickControl({ text: 'Editar perfil' });
  await waitFor(
    `Boolean(document.querySelector('#profile-name')) && document.activeElement?.id === 'profile-name'`,
    'profile edit form open with name focused'
  );
  await auditState('profile: edit', { themes: ['light', 'dark'] });

  await setInput('#profile-name', '');
  await setInput('#profile-email', 'correo-invalido');
  await clickControl({ text: 'Guardar cambios' });
  await waitFor(
    `Boolean(document.querySelector('[role="dialog"] [role="alert"]')) && Boolean(document.querySelector('#profile-name-error')) && Boolean(document.querySelector('#profile-email-error'))`,
    'profile validation errors'
  );
  await auditState('profile: errors', { themes: ['light', 'dark'] });

  await setInput('#profile-name', 'Ana Pérez');
  await setInput('#profile-email', 'ana@example.com');
  await clickControl({ text: 'Guardar cambios' });
  await waitFor(
    `document.getElementById('profile-title')?.textContent.trim() === 'Ana Pérez' && document.querySelector('[role="dialog"] [role="status"]')?.textContent.includes('Perfil actualizado.') === true`,
    'profile saved'
  );
  const storedProfile = await evalValue(`localStorage.getItem('fakestore:profile')`);
  expect(
    typeof storedProfile === 'string' && JSON.parse(storedProfile).name === 'Ana Pérez',
    'saved profile should persist to localStorage'
  );
  await auditState('profile: saved', { themes: ['light'] });

  await pressEscape();
  await waitFor(`!document.querySelector('[role="dialog"]')`, 'profile dialog closed with Escape');
  await waitFor(
    `document.activeElement?.getAttribute('aria-label') === 'Abrir perfil'`,
    'focus returns to profile trigger'
  );
  expectDataRequests({});
}

async function contactScenario() {
  await resetApp('/contact');
  await waitContactLoaded();
  expectDataRequests({});

  await auditState('contact: initial', { themes: ['light', 'dark'] });

  await clickControl({ text: 'Enviar mensaje' });
  await waitFor(
    `Boolean(document.querySelector('form [role="alert"]')) && Boolean(document.querySelector('#contact-name-error')) && Boolean(document.querySelector('#contact-email-error')) && Boolean(document.querySelector('#contact-message-error'))`,
    'contact validation errors'
  );
  await auditState('contact: errors', { themes: ['light', 'dark'] });

  await setInput('#contact-name', 'Ana Pérez');
  await setInput('#contact-email', 'ana@example.com');
  await setInput('#contact-message', 'Hola, necesito ayuda con mi compra.');
  await clickControl({ text: 'Enviar mensaje' });
  await waitFor(
    `document.querySelector('form [role="status"]')?.textContent.includes('¡Gracias!') === true`,
    'contact success message'
  );
  const resetValues = await evalValue(`(() => ({
    name: document.querySelector('#contact-name')?.value,
    email: document.querySelector('#contact-email')?.value,
    message: document.querySelector('#contact-message')?.value,
  }))()`);
  expect(
    resetValues.name === '' && resetValues.email === '' && resetValues.message === '',
    `contact form should reset after submit, got ${JSON.stringify(resetValues)}`
  );
  await auditState('contact: success', { themes: ['light', 'dark'] });
  expectDataRequests({});
}

async function notFoundScenario() {
  await resetApp('/no-existe');
  await waitFor(
    `document.querySelector('main h1')?.textContent.trim() === 'Página no encontrada'`,
    '404 page heading'
  );
  expectDataRequests({});
  await auditState('not-found: route', { themes: ['light', 'dark'] });

  await resetApp('/products/abc');
  await waitFor(
    `document.querySelector('main h1')?.textContent.trim() === 'No encontramos este producto'`,
    'invalid product id heading'
  );
  expectDataRequests({});
  await auditState('not-found: invalid product id', { themes: ['light', 'dark'] });

  await resetApp('/products/999');
  await waitFor(
    `document.querySelector('main h1')?.textContent.trim() === 'No encontramos este producto'`,
    'missing product heading'
  );
  expectDataRequests({ '/products/999': 1 });
  await auditState('not-found: missing product', { themes: ['light', 'dark'] });
}

async function responsiveScenario() {
  const viewports = [
    { width: 320, height: 720 },
    { width: 375, height: 812 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ];
  const routes = [
    {
      path: '/',
      ready: `document.querySelectorAll('#products article').length === ${EXPECTED_TOTAL_PRODUCTS}`,
    },
    {
      path: '/products',
      ready: `document.querySelector('main h1')?.textContent.trim() === 'Productos' && document.querySelectorAll('#products article').length === ${EXPECTED_TOTAL_PRODUCTS}`,
    },
    {
      path: '/products/1',
      ready: `document.querySelector('main article h1')?.textContent.trim() === ${JSON.stringify(FIRST_TITLE)}`,
    },
    {
      path: '/contact',
      ready: `document.querySelector('main h1')?.textContent.trim() === 'Contacto'`,
    },
    {
      path: '/no-existe',
      ready: `document.querySelector('main h1')?.textContent.trim() === 'Página no encontrada'`,
    },
  ];

  const measureOverflow = async (label) => {
    const metrics = await evalValue(`(() => {
      const documentElement = document.documentElement;
      const body = document.body;
      return {
        innerWidth: window.innerWidth,
        documentScrollWidth: documentElement.scrollWidth,
        bodyScrollWidth: body.scrollWidth,
        documentClientWidth: documentElement.clientWidth,
      };
    })()`);
    const width = await evalValue(`window.innerWidth`);
    const passed = metrics.documentScrollWidth <= width && metrics.bodyScrollWidth <= width;
    state.overflow.push({ label, width, ...metrics, passed });
    expect(
      passed,
      `horizontal overflow on ${label} at ${width}px: document ${metrics.documentScrollWidth}px, body ${metrics.bodyScrollWidth}px`
    );
  };

  for (const route of routes) {
    await setViewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
    await resetApp(route.path);
    await waitFor(route.ready, `route ${route.path} ready`);
    for (const viewport of viewports) {
      await setViewport(viewport.width, viewport.height);
      await measureOverflow(`${route.path} @ ${viewport.width}x${viewport.height}`);
    }
  }

  await setViewport(320, 720);
  await resetApp('/');
  await waitCatalogLoaded();
  await clickControl({ ariaLabel: 'Abrir menú' });
  await waitFor(
    `Boolean(document.querySelector('#mobile-menu')) && document.querySelector('button[aria-expanded="true"]') !== null`,
    'mobile menu open'
  );
  await measureOverflow('/ (mobile menu open) @ 320x720');
  await pressEscape();
  await waitFor(
    `!document.querySelector('#mobile-menu') && document.activeElement?.getAttribute('aria-label') === 'Abrir menú'`,
    'mobile menu closed with Escape and focus restored'
  );

  await setViewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
}

async function themeScenario() {
  await setViewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
  await resetApp('/');
  await waitCatalogLoaded();

  const initial = await evalValue(`(() => ({
    theme: document.documentElement.dataset.theme,
    stored: localStorage.getItem('fakestore:theme'),
    toggleLabel: document.querySelector('button[aria-label="Cambiar a tema oscuro"], button[aria-label="Cambiar a tema claro"]')?.getAttribute('aria-label') ?? null,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }))()`);
  expect(
    initial.theme === 'light' && initial.stored === 'light',
    `expected initial light theme, got ${JSON.stringify(initial)}`
  );
  expect(
    initial.toggleLabel === 'Cambiar a tema oscuro',
    `unexpected initial toggle label ${initial.toggleLabel}`
  );
  expect(
    initial.colorScheme.includes('light'),
    `expected light color-scheme, got ${initial.colorScheme}`
  );

  await clickControl({ ariaLabel: 'Cambiar a tema oscuro' });
  await waitFor(
    `document.documentElement.dataset.theme === 'dark' && localStorage.getItem('fakestore:theme') === 'dark' && Boolean(document.querySelector('button[aria-label="Cambiar a tema claro"]'))`,
    'dark theme applied'
  );
  const darkScheme = await evalValue(`getComputedStyle(document.documentElement).colorScheme`);
  expect(darkScheme.includes('dark'), `expected dark color-scheme, got ${darkScheme}`);

  await reloadPage();
  await waitCatalogLoaded();
  const persisted = await evalValue(`(() => ({
    theme: document.documentElement.dataset.theme,
    stored: localStorage.getItem('fakestore:theme'),
    toggleLabel: document.querySelector('button[aria-label="Cambiar a tema oscuro"], button[aria-label="Cambiar a tema claro"]')?.getAttribute('aria-label') ?? null,
  }))()`);
  expect(
    persisted.theme === 'dark' && persisted.stored === 'dark',
    `dark theme should persist across reloads, got ${JSON.stringify(persisted)}`
  );
  expect(
    persisted.toggleLabel === 'Cambiar a tema claro',
    `expected dark toggle label after reload, got ${persisted.toggleLabel}`
  );

  await clickControl({ ariaLabel: 'Cambiar a tema claro' });
  await waitFor(
    `document.documentElement.dataset.theme === 'light' && localStorage.getItem('fakestore:theme') === 'light' && Boolean(document.querySelector('button[aria-label="Cambiar a tema oscuro"]'))`,
    'light theme restored'
  );

  await sendCdp('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await waitFor(
    `matchMedia('(prefers-reduced-motion: reduce)').matches === true`,
    'reduced motion emulation'
  );
  const motion = await evalValue(`(() => {
    const parseTime = (value) =>
      Math.max(
        0,
        ...value.split(',').map((part) => {
          const trimmed = part.trim();
          const number = Number.parseFloat(trimmed);
          return trimmed.endsWith('ms') ? number / 1000 : number;
        })
      );
    const htmlStyle = getComputedStyle(document.documentElement);
    const linkStyle = getComputedStyle(document.querySelector('a[href="#products"]'));
    const probe = document.createElement('div');
    probe.className = 'animate-pulse';
    document.body.appendChild(probe);
    const probeStyle = getComputedStyle(probe);
    const animationDuration = parseTime(probeStyle.animationDuration);
    probe.remove();
    return {
      scrollBehavior: htmlStyle.scrollBehavior,
      transitionDuration: parseTime(linkStyle.transitionDuration),
      animationDuration,
    };
  })()`);
  expect(
    motion.scrollBehavior === 'auto',
    `reduced motion should disable smooth scrolling, got ${motion.scrollBehavior}`
  );
  expect(
    motion.transitionDuration <= 0.01,
    `reduced motion transition duration should be <= 10ms, got ${motion.transitionDuration}s`
  );
  expect(
    motion.animationDuration <= 0.01,
    `reduced motion animation duration should be <= 10ms, got ${motion.animationDuration}s`
  );

  await sendCdp('Emulation.setEmulatedMedia', { features: [] });
  await waitFor(
    `matchMedia('(prefers-reduced-motion: reduce)').matches === false`,
    'reduced motion emulation cleared'
  );
}

function summarizeReport(extra = {}) {
  const scenariosPassed = state.scenarios.filter((scenario) => scenario.passed).length;
  const assertions = state.scenarios.reduce((total, scenario) => total + scenario.assertions, 0);
  const axeViolations = state.audits.axe.reduce(
    (total, entry) => total + entry.violations.length,
    0
  );
  const axeIncomplete = state.audits.axe.reduce(
    (total, entry) => total + entry.incomplete.reduce((sum, item) => sum + item.nodes, 0),
    0
  );
  const unnamedControls = state.audits.ax.reduce((total, entry) => total + entry.unnamed.length, 0);
  const overflowFailures = state.overflow.filter((entry) => !entry.passed).length;
  const issues = state.runtimeIssues;
  const runtimeIssueCount =
    issues.consoleErrors.length +
    issues.consoleWarnings.length +
    issues.logErrors.length +
    issues.logWarnings.length +
    issues.pageExceptions.length +
    issues.badResponses.length +
    issues.networkFailures.length +
    issues.externalRequests.length +
    issues.internalErrors.length;
  return {
    passed:
      !extra.error &&
      scenariosPassed === state.scenarios.length &&
      state.scenarios.length > 0 &&
      runtimeIssueCount === 0,
    scenarios: state.scenarios.length,
    scenariosPassed,
    assertions,
    axeRuns: state.audits.axe.length,
    axeViolations,
    axeIncomplete,
    axStates: state.audits.ax.length,
    unnamedControls,
    overflowChecks: state.overflow.length,
    overflowFailures,
    totalInterceptedRequests: state.totals.intercepted,
    apiDataRequests: { ...state.totals.data },
    apiImageRequests: state.totals.images,
    runtimeIssueCount,
  };
}

function writeReport(extra = {}) {
  const report = {
    generatedAt: new Date().toISOString(),
    durationMs: extra.durationMs ?? 0,
    baseUrl: BASE_URL,
    chromePath: extra.chromePath ?? null,
    nodeVersion: process.version,
    summary: summarizeReport(extra),
    scenarios: state.scenarios,
    audits: state.audits,
    overflow: state.overflow,
    runtimeIssues: state.runtimeIssues,
    error: extra.error ?? null,
  };
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

function printRuntimeIssues() {
  const issues = state.runtimeIssues;
  const sections = [
    ['Console errors', issues.consoleErrors],
    ['Console warnings', issues.consoleWarnings],
    ['Log errors', issues.logErrors],
    ['Log warnings', issues.logWarnings],
    ['Page exceptions', issues.pageExceptions],
    ['HTTP >= 400 responses', issues.badResponses],
    ['Network failures', issues.networkFailures],
    ['Unexpected external requests', issues.externalRequests],
    ['Internal smoke errors', issues.internalErrors],
  ];
  for (const [label, items] of sections) {
    if (items.length === 0) continue;
    console.error(`\n${label}:`);
    for (const item of items.slice(0, 10)) {
      console.error(`  - ${typeof item === 'string' ? item : JSON.stringify(item)}`);
    }
  }
}

async function main() {
  const startedAt = Date.now();
  let chromePath = null;
  let fatalError = null;
  try {
    verifyFixtureAssumptions();
    state.preview = await startPreview();
    chromePath = findChrome();
    state.userDataDir = mkdtempSync(path.join(tmpdir(), 'fakestore-smoke-'));
    const chrome = await launchChrome(chromePath, state.userDataDir);
    state.chrome = chrome.child;
    const wsUrl = `ws://127.0.0.1:${chrome.port}${chrome.wsPath}`;
    state.cdp = new CdpClient(wsUrl);
    await state.cdp.connect();
    await setupPage(state.cdp);

    await runScenario('catalog home, data and structure', catalogScenario);
    await runScenario('local fonts and hashed asset caching', assetsScenario);
    await runScenario('search debounce and clear', searchScenario);
    await runScenario('category filter toggle', filterScenario);
    await runScenario('product detail', detailScenario);
    await runScenario('cart drawer, checkout and empty states', cartScenario);
    await runScenario('profile view, edit, validation and persistence', profileScenario);
    await runScenario('contact validation and success', contactScenario);
    await runScenario('404 and product-not-found routes', notFoundScenario);
    await runScenario('responsive overflow at 5 viewports', responsiveScenario);
    await runScenario('theme persistence and reduced motion', themeScenario);
  } catch (error) {
    fatalError = error instanceof Error ? error.message : String(error);
  } finally {
    const durationMs = Date.now() - startedAt;
    const report = writeReport({ durationMs, chromePath, error: fatalError });
    const summary = report.summary;
    console.log('');
    console.log(`Base URL: ${BASE_URL}`);
    console.log(`Chrome: ${chromePath ?? 'not resolved'}`);
    console.log(
      `Scenarios: ${summary.scenariosPassed}/${summary.scenarios} passed (${summary.assertions} assertions)`
    );
    console.log(
      `Axe: ${summary.axeRuns} runs, ${summary.axeViolations} violations, ${summary.axeIncomplete} incomplete nodes`
    );
    console.log(
      `AX tree: ${summary.axStates} states, ${summary.unnamedControls} unnamed interactive controls`
    );
    console.log(
      `Responsive: ${summary.overflowChecks} checks, ${summary.overflowFailures} overflow failures`
    );
    console.log(
      `API interception: ${summary.totalInterceptedRequests} requests fulfilled from fixtures`
    );
    console.log(`Report: ${REPORT_PATH}`);
    if (fatalError) console.error(`\nFatal error: ${fatalError}`);
    printRuntimeIssues();
    if (!summary.passed) {
      console.log('\nSmoke FAILED.');
      process.exitCode = 1;
    } else {
      console.log('\nSmoke PASSED.');
    }

    try {
      state.cdp?.close();
    } catch {
      // Ignore close errors.
    }
    await terminateChild(state.chrome);
    await terminateChild(state.preview);
    if (state.userDataDir) {
      try {
        rmSync(state.userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
      } catch {
        // Best-effort cleanup of the temporary browser profile.
      }
    }
  }
}

await main();

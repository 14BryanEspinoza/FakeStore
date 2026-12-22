#!/usr/bin/env node
/**
 * Static server for the production build used by Lighthouse CI.
 *
 * Serves `dist/` with SPA fallback and mocks the FakeStore API (plus product
 * images) from local fixtures so audits run fully offline and deterministically.
 * Build with `VITE_API_BASE_URL=/api` so the app requests same-origin `/api/*`.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const FIXTURES_DIR = path.join(REPO_ROOT, 'src', 'lib', '__fixtures__');
const HOST = process.env.LIGHTHOUSE_HOST ?? '127.0.0.1';
const PORT = Number(process.env.LIGHTHOUSE_PORT ?? 4173);
const ORIGIN = `http://${HOST}:${PORT}`;

const PLACEHOLDER_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">',
  '<rect width="400" height="400" fill="#e2e8f0"/>',
  '<rect x="96" y="96" width="208" height="208" rx="24" fill="#94a3b8"/>',
  '</svg>',
].join('');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function readFixture(name) {
  return JSON.parse(readFileSync(path.join(FIXTURES_DIR, name), 'utf8'));
}

function rewriteImageUrl(product) {
  return {
    ...product,
    image: product.image.replace('https://fakestoreapi.com/img/', `${ORIGIN}/api/img/`),
  };
}

const categoriesFixture = readFixture('categories.json');
const productsFixture = readFixture('products.json').map(rewriteImageUrl);
const productFixture = rewriteImageUrl(readFixture('product.json'));

if (!existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('dist/index.html not found. Run `VITE_API_BASE_URL=/api pnpm build` first.');
  process.exit(1);
}

function sendJson(response, value, status = 200) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

function sendSvg(response) {
  response.writeHead(200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  response.end(PLACEHOLDER_SVG);
}

function handleApi(request, response, pathname) {
  if (!pathname.startsWith('/api/')) return false;

  if (pathname === '/api/products') {
    sendJson(response, productsFixture);
    return true;
  }

  if (pathname === '/api/products/categories') {
    sendJson(response, categoriesFixture);
    return true;
  }

  const productMatch = /^\/api\/products\/(\d+)$/.exec(pathname);
  if (productMatch) {
    const id = Number(productMatch[1]);
    if (id === 999) {
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end('');
      return true;
    }
    const product =
      id === 1 ? productFixture : (productsFixture.find((item) => item.id === id) ?? null);
    if (product) {
      sendJson(response, product);
      return true;
    }
    sendJson(response, { message: 'not found' }, 404);
    return true;
  }

  if (pathname.startsWith('/api/products/category/')) {
    const category = decodeURIComponent(pathname.slice('/api/products/category/'.length));
    sendJson(
      response,
      productsFixture.filter((product) => product.category === category)
    );
    return true;
  }

  if (pathname.startsWith('/api/img/')) {
    sendSvg(response);
    return true;
  }

  sendJson(response, { message: 'not found' }, 404);
  return true;
}

function resolveStaticFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const relative = decoded.replace(/^\/+/, '');
  const candidate = path.resolve(DIST_DIR, relative);
  const insideDist = candidate === DIST_DIR || candidate.startsWith(`${DIST_DIR}${path.sep}`);

  if (insideDist && existsSync(candidate) && statSync(candidate).isFile()) {
    return candidate;
  }

  if (insideDist && path.extname(relative) === '') {
    const htmlCandidate = path.join(DIST_DIR, 'index.html');
    if (existsSync(htmlCandidate)) return htmlCandidate;
  }

  return null;
}

function handleStatic(request, response, pathname) {
  const filePath = resolveStaticFile(pathname);
  if (!filePath) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  const relativePath = path.relative(DIST_DIR, filePath);
  const isHashedAsset = relativePath.startsWith(`assets${path.sep}`);
  const contentType =
    MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };

  if (request.method === 'HEAD') {
    response.writeHead(200, headers);
    response.end();
    return;
  }

  const body = readFileSync(filePath);
  headers['Content-Length'] = String(body.length);
  response.writeHead(200, headers);
  response.end(body);
}

const server = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }

  let url;
  try {
    url = new URL(request.url ?? '/', ORIGIN);
  } catch {
    response.writeHead(400);
    response.end();
    return;
  }

  try {
    if (handleApi(request, response, url.pathname)) return;
    handleStatic(request, response, url.pathname);
  } catch (error) {
    console.error('Lighthouse mock server error:', error);
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Internal server error');
  }
});

server.on('error', (error) => {
  console.error(`Lighthouse mock server error: ${error.message}`);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`Lighthouse mock server running at ${ORIGIN}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}

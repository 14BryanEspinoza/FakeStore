module.exports = {
  ci: {
    collect: {
      url: ['http://127.0.0.1:4173/', 'http://127.0.0.1:4173/products/1'],
      startServerCommand: 'node scripts/lighthouse-server.mjs',
      startServerReadyPattern: 'Lighthouse mock server running',
      startServerReadyTimeout: 15000,
      numberOfRuns: 2,
      settings: {
        chromeFlags: '--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage',
      },
    },
    assert: {
      assertions: {
        'categories:accessibility': ['error', { minScore: 1 }],
        'categories:seo': ['error', { minScore: 1 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'errors-in-console': ['error', { minScore: 1 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        'resource-summary:script:size': ['error', { maxNumericValue: 400000 }],
        'resource-summary:total:size': ['error', { maxNumericValue: 480000 }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: '.lighthouse',
    },
  },
};

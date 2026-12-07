/*
===============================================================================
 Family Chalk Planner | Build | playwright.demo.config.ts
===============================================================================
 Version:   1.5.0
 Author:    Joshua D. Miller, Claude
 Created:   2026-12-07
 Updated:   2026-12-07

 Purpose:
     The demo's browser tests (test/e2e/demo.spec.ts), on the demo as the
     site serves it (test/demo-site.ts), in Chromium, Firefox or WebKit
     (BROWSER, as playwright.config.ts).
       npm run build && npm run build:demo && npm run test:demo
===============================================================================
 CHANGELOG
===============================================================================
 Version   Date         Author    Description
 -------   ----------   -------   --------------------------------------------
 1.5.0     2026-12-07   joshua    New file.
                        claude
===============================================================================
*/

import { defineConfig } from '@playwright/test';

const browserName = (process.env.BROWSER as 'chromium' | 'firefox' | 'webkit' | undefined) || 'chromium';
export const DEMO_URL = 'http://127.0.0.1:4180/projects/family-chalk-planner/demo/';

export default defineConfig({
  testDir: 'test/e2e',
  testMatch: 'demo.spec.ts',
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  webServer: { command: 'node test/demo-site.ts', url: DEMO_URL, reuseExistingServer: !process.env.CI },
  use: {
    browserName,
    baseURL: DEMO_URL,
    viewport: { width: 1180, height: 820 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions:
      browserName === 'chromium' && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  }
});

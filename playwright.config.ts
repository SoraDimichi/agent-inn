import { defineConfig, type Project } from '@playwright/test';

const sizes = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1366, height: 650 },
  tablet: { width: 768, height: 1024 },
  sideways: { width: 844, height: 390 },
  phone: { width: 390, height: 844 },
  small: { width: 320, height: 640 },
};

/** Chromium runs the tests in each size. A test with the tag @once needs only one size. */
const chromium = Object.entries(sizes).map(([name, viewport]): Project => ({
  name,
  grepInvert: name === 'desktop' ? undefined : /@once/,
  use: {
    viewport,
    launchOptions: {
      // Playwright hides the scrollbar. Guests have one, and it takes room.
      ignoreDefaultArgs: ['--hide-scrollbars'],
      // Like the browser of a new guest: no sound before a click.
      args: ['--autoplay-policy=document-user-activation-required'],
    },
  },
}));

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: {
    // SITE_URL=https://... tests a published page.
    baseURL: process.env.SITE_URL ?? 'http://localhost:8766/',
    javaScriptEnabled: false,
  },
  webServer: process.env.SITE_URL ? undefined : {
    // Not the port of "npm start", so both can run at the same time.
    command: 'node workshop/serve.mjs 8766',
    // Not `url`: in WSL a request to a port without a server gets no answer, and Playwright would wait for minutes.
    wait: { stdout: /localhost:8766/ },
  },
  projects: [
    ...chromium,
    // The players of these two are made with JavaScript. The page itself has none, a test checks that.
    { name: 'firefox', use: { browserName: 'firefox', viewport: sizes.desktop, javaScriptEnabled: true } },
    { name: 'webkit', use: { browserName: 'webkit', viewport: sizes.desktop, javaScriptEnabled: true } },
  ],
});

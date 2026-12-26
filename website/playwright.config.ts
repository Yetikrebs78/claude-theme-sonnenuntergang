import { defineConfig, devices } from "@playwright/test";

/**
 * Vorher `npm run build`. Ohne Angabe laufen alle Geräte:
 *   npx playwright install && npm run e2e
 * Nur Chromium: npm run e2e -- --project=windows-chrome --project=android
 */
const rechner = { viewport: { width: 1440, height: 900 } };
const webgl = { launchOptions: { args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"] } };

export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 2,
  use: { baseURL: "http://localhost:3123", locale: "de-DE", contextOptions: { reducedMotion: "reduce" } },
  webServer: { command: "npx next start -p 3123", url: "http://localhost:3123", reuseExistingServer: true },
  projects: [
    { name: "windows-chrome", use: { ...devices["Desktop Chrome"], ...rechner, ...webgl } },
    { name: "android", use: { ...devices["Pixel 7"], ...webgl } },
    { name: "android-quer", use: { ...devices["Pixel 7 landscape"], ...webgl } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], ...rechner } },
    { name: "mac-safari", use: { ...devices["Desktop Safari"], ...rechner } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
    { name: "iphone-klein", use: { ...devices["iPhone SE"] } },
    { name: "ipad", use: { ...devices["iPad (gen 7)"] } },
  ],
});

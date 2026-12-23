import { defineConfig } from "@playwright/test";

/** Runs against a local Supabase only. Set BASE_URL to reuse a server that is already running. */
const base = process.env.BASE_URL ?? "http://localhost:3100";
export default defineConfig({
  testDir: "tests/e2e", globalSetup: "./tests/e2e/global-setup.ts", timeout: 90_000, expect: { timeout: 15_000 }, workers: 3, fullyParallel: false, retries: 0, reporter: [["list"]],
  projects: [{ name: "main", testIgnore: /switches/ }, { name: "switches", testMatch: /switches/, dependencies: ["main"] }], // switches change settings for everyone, so they run alone
  use: { baseURL: base, viewport: { width: 1360, height: 900 }, trace: "retain-on-failure", launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] } },
  webServer: process.env.BASE_URL ? undefined : { command: "npx next start -p 3100", url: `${base}/fr/home`, env: { NEXT_PUBLIC_SITE_URL: base }, reuseExistingServer: false },
});

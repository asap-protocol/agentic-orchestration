import { defineConfig, devices } from "@playwright/test"

// E2E_PORT: 3099 avoids conflict with dev on 3000. Set E2E_REUSE_SERVER=1 to reuse dev on 3000.
const E2E_PORT = process.env.E2E_REUSE_SERVER ? 3000 : Number(process.env.E2E_PORT) || 3099
const baseURL = `http://localhost:${E2E_PORT}`

process.env.AUTH_URL = baseURL
process.env.NEXT_PUBLIC_APP_URL = baseURL

const server = (port: number, variables: string) => {
  const url = `http://localhost:${port}`
  return {
    command: `PORT=${port} AUTH_URL=${url} NEXT_PUBLIC_APP_URL=${url} NODE_ENV=test ${variables} npm start`,
    url,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  }
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 3,
  reporter: "html",
  globalSetup: "./playwright.global-setup.ts",
  use: {
    baseURL,
    trace: "on-first-retry",
    actionTimeout: 15_000,
  },
  expect: {
    timeout: 10_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    server(
      E2E_PORT,
      "PLAYWRIGHT_E2E=1 AI_GATEWAY_API_KEY=fake NODE_OPTIONS=--import=./e2e/fake-network.mjs",
    ),
    // Nobody is signed in here, so it has the pages to sign in and to sign up.
    ...(process.env.E2E_REUSE_SERVER
      ? []
      : [server(E2E_PORT + 1, "AUTH_SECRET=only-for-the-tests-32-characters-long")]),
  ],
})

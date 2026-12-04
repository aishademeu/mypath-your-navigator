import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // Several scenarios deliberately reuse the same isolated QA personas and
  // exercise consent state transitions; keep them deterministic and ordered.
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    // The app's Nitro build targets Cloudflare Workers, while the current
    // TanStack Vite preview plugin expects a Node dist/server/server.js.
    // Run the actual TanStack app in Vite dev mode for browser integration
    // tests; the independent quality workflow still validates production build.
    command: "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});

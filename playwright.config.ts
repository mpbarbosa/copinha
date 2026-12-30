import { defineConfig, devices } from "@playwright/test";

const porta = Number(process.env.E2E_PORT ?? 3100);

/** Roda contra o pacote de produção: `npm run build` antes. */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${porta}`,
    // E2E_CHANNEL=chrome usa o Chrome instalado, sem baixar o Chromium do Playwright.
    channel: process.env.E2E_CHANNEL,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } } },
  ],
  webServer: {
    command: "node dist/server.cjs",
    url: `http://127.0.0.1:${porta}/api/health`,
    env: { ...process.env, NODE_ENV: "production", PORT: String(porta), COPINHA_MANUAL: "test-results/sem-lancamentos.json", COPINHA_ESPN_MEMORIA: "test-results/sem-espn.json", COPINHA_ESPN_URL: "", COPINHA_SUMULAS_URL: "" } as Record<string, string>,
  },
});

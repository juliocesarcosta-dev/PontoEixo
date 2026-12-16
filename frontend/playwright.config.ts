import { defineConfig, devices } from "@playwright/test";

/**
 * Testes E2E: o navegador usa o sistema de verdade (frontend + backend + banco).
 *
 * `npm run test:e2e` sobe tudo sozinho, em portas próprias para não conflitar
 * com o ambiente de desenvolvimento (3000/8080/5432):
 *   - Postgres descartável em 5434 (container "pontoeixo-e2e", apagado no fim)
 *   - backend em 8090
 *   - build de produção do frontend em 3100 (pasta .next-e2e)
 *
 * Requer Docker e Java 17.
 */
const PORTA_FRONTEND = 3100;
const PORTA_BACKEND = 8090;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  globalTeardown: "./e2e/infra/encerrar.ts",

  use: {
    baseURL: `http://localhost:${PORTA_FRONTEND}`,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // WebGL por software, para a vista 3D funcionar sem placa de vídeo (CI, headless).
        launchOptions: { args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] },
      },
    },
  ],

  webServer: [
    {
      name: "Backend",
      command: "bash e2e/infra/subir-backend.sh",
      url: `http://localhost:${PORTA_BACKEND}/actuator/health`,
      env: { PORTA_BACKEND: String(PORTA_BACKEND), FRONTEND_URL: `http://localhost:${PORTA_FRONTEND}` },
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
      stdout: "ignore",
    },
    {
      name: "Frontend",
      command: `npx next build && npx next start -p ${PORTA_FRONTEND}`,
      url: `http://localhost:${PORTA_FRONTEND}/login`,
      env: { BACKEND_URL: `http://localhost:${PORTA_BACKEND}`, NEXT_DIST_DIR: ".next-e2e" },
      timeout: 240_000,
      reuseExistingServer: !process.env.CI,
      stdout: "ignore",
    },
  ],
});

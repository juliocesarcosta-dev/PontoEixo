import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Testes unitários e de componentes (Vitest + Testing Library + MSW).
 * Os testes E2E ficam em e2e/ e rodam com o Playwright (playwright.config.ts).
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // Roteador falso: os componentes usam useRouter/useSearchParams sem o Next rodando.
      "next/navigation": fileURLToPath(new URL("./testes/next-navigation.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "http://localhost:3000" } },
    setupFiles: ["./testes/configuracao.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    restoreMocks: true,
  },
});

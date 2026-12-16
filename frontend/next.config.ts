import type { NextConfig } from "next";

/** Endereço do backend Spring. No Docker/VPS vem da variável de ambiente. */
const urlDoBackend = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  // O E2E usa uma pasta de build separada, para não brigar com o `next dev`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Toda chamada a /api/* é repassada ao backend. Para o navegador, frontend e
   * API ficam no mesmo endereço: o cookie de sessão e o de CSRF funcionam sem
   * CORS e sem SameSite=None.
   */
  async rewrites() {
    return [{ source: "/api/:caminho*", destination: `${urlDoBackend}/api/:caminho*` }];
  },
};

export default nextConfig;

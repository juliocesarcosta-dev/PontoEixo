import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { redefinirNavegacao } from "./next-navigation";
import { servidor } from "./servidor";

/*
 * O fetch do Node não aceita URL relativa ("/api/imoveis"), e o navegador
 * aceita. Resolve contra o endereço da página do jsdom, como o navegador faria.
 */
const fetchOriginal = globalThis.fetch;
globalThis.fetch = (entrada: RequestInfo | URL, init?: RequestInit) =>
  fetchOriginal(typeof entrada === "string" ? new URL(entrada, window.location.href) : entrada, init);

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  servidor.resetHandlers();
  cleanup();
  redefinirNavegacao();
  // Cada teste começa sem cookies (sessão/CSRF).
  for (const cookie of document.cookie.split("; ").filter(Boolean)) {
    document.cookie = `${cookie.split("=")[0]}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
});

afterAll(() => servidor.close());

import { vi } from "vitest";

/**
 * Substituto de `next/navigation` nos testes de componente (ligado pelo alias
 * em vitest.config.mts). Os testes mudam `navegacao.caminho` e
 * `navegacao.parametros` e conferem as chamadas em `roteador`.
 */
export const roteador = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

export const navegacao = {
  caminho: "/",
  parametros: new URLSearchParams(),
  params: {} as Record<string, string>,
};

export function redefinirNavegacao() {
  Object.values(roteador).forEach((fn) => fn.mockReset());
  navegacao.caminho = "/";
  navegacao.parametros = new URLSearchParams();
  navegacao.params = {};
}

export const useRouter = () => roteador;
export const usePathname = () => navegacao.caminho;
export const useSearchParams = () => navegacao.parametros;
export const useParams = () => navegacao.params;
export const redirect = vi.fn();
export const notFound = vi.fn();

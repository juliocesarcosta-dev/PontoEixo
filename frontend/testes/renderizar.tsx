import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { ProvedorDeAvisos } from "@/componentes/ui/avisos";

/** Renderiza com os mesmos provedores do app (TanStack Query sem novas tentativas, avisos). */
export function renderizar(elemento: ReactElement, opcoes?: RenderOptions) {
  const clienteDeConsultas = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Provedores({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={clienteDeConsultas}>
        <ProvedorDeAvisos>{children}</ProvedorDeAvisos>
      </QueryClientProvider>
    );
  }
  return {
    usuario: userEvent.setup(),
    clienteDeConsultas,
    ...render(elemento, { wrapper: Provedores, ...opcoes }),
  };
}

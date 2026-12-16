"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ErroApi } from "@/api/cliente";
import { ProvedorDeAvisos } from "@/componentes/ui/avisos";

export function Provedores({ children }: { children: ReactNode }) {
  const [clienteDeConsultas] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // Erros 4xx não melhoram tentando de novo.
            retry: (tentativas, erro) =>
              !(erro instanceof ErroApi && erro.status < 500) && tentativas < 2,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={clienteDeConsultas}>
      <ProvedorDeAvisos>{children}</ProvedorDeAvisos>
    </QueryClientProvider>
  );
}

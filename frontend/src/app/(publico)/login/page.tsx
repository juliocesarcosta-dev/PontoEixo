import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaLogin() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Entrar</h1>
      <p className="mt-1 mb-8 text-sm text-tinta-suave">Acesse sua conta para gerenciar seus imóveis.</p>
      {/* useSearchParams precisa de um Suspense acima (Cache Components). */}
      <Suspense>
        <FormularioLogin />
      </Suspense>
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { Configuracoes } from "./configuracoes";

export const metadata: Metadata = { title: "Configurações" };

export default function PaginaConfiguracoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <Configuracoes />
    </Suspense>
  );
}

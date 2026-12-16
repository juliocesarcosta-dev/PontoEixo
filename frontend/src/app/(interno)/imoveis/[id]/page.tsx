import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { DetalheDoImovel } from "./detalhe-do-imovel";

export const metadata: Metadata = { title: "Imóvel" };

export default function PaginaImovel() {
  return (
    <Suspense fallback={<Carregando />}>
      <DetalheDoImovel />
    </Suspense>
  );
}

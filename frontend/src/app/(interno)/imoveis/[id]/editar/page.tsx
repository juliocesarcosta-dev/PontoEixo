import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { EdicaoDoImovel } from "./edicao-do-imovel";

export const metadata: Metadata = { title: "Editar imóvel" };

export default function PaginaEditarImovel() {
  return (
    <Suspense fallback={<Carregando />}>
      <EdicaoDoImovel />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { ListaDeImoveis } from "./lista-de-imoveis";

export const metadata: Metadata = { title: "Imóveis" };

export default function PaginaImoveis() {
  return (
    <Suspense fallback={<Carregando />}>
      <ListaDeImoveis />
    </Suspense>
  );
}

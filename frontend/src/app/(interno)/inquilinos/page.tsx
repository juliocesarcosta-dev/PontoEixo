import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { ListaDeInquilinos } from "./lista-de-inquilinos";

export const metadata: Metadata = { title: "Inquilinos" };

export default function PaginaInquilinos() {
  return (
    <Suspense fallback={<Carregando />}>
      <ListaDeInquilinos />
    </Suspense>
  );
}

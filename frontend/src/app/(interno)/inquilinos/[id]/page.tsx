import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { DetalheDoInquilino } from "./detalhe-do-inquilino";

export const metadata: Metadata = { title: "Inquilino" };

export default function PaginaInquilino() {
  return (
    <Suspense fallback={<Carregando />}>
      <DetalheDoInquilino />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { NovoInquilino } from "./novo-inquilino";

export const metadata: Metadata = { title: "Novo inquilino" };

export default function PaginaNovoInquilino() {
  return (
    <Suspense fallback={<Carregando />}>
      <NovoInquilino />
    </Suspense>
  );
}

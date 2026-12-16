import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { EdicaoDoInquilino } from "./edicao-do-inquilino";

export const metadata: Metadata = { title: "Editar inquilino" };

export default function PaginaEditarInquilino() {
  return (
    <Suspense fallback={<Carregando />}>
      <EdicaoDoInquilino />
    </Suspense>
  );
}

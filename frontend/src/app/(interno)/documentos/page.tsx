import type { Metadata } from "next";
import { Suspense } from "react";
import { Carregando } from "@/componentes/ui/estados";
import { PaginaDeDocumentos } from "./pagina-de-documentos";

export const metadata: Metadata = { title: "Documentos" };

export default function PaginaDocumentos() {
  return (
    <Suspense fallback={<Carregando />}>
      <PaginaDeDocumentos />
    </Suspense>
  );
}

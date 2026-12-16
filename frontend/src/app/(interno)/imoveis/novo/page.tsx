import type { Metadata } from "next";
import { NovoImovel } from "./novo-imovel";

export const metadata: Metadata = { title: "Novo imóvel" };

export default function PaginaNovoImovel() {
  return <NovoImovel />;
}

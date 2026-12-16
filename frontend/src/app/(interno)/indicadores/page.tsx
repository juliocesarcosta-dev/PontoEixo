import type { Metadata } from "next";
import { Indicadores } from "./indicadores";

export const metadata: Metadata = { title: "Indicadores" };

export default function PaginaIndicadores() {
  return <Indicadores />;
}

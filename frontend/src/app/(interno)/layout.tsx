import type { ReactNode } from "react";
import { Estrutura } from "@/componentes/layout/estrutura";

export default function LayoutInterno({ children }: { children: ReactNode }) {
  return <Estrutura>{children}</Estrutura>;
}

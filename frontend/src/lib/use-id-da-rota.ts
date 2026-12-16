"use client";

import { useParams } from "next/navigation";

/** Lê o [id] numérico da URL (ex.: /imoveis/12 → 12). */
export function useIdDaRota(): number {
  const parametros = useParams<{ id: string }>();
  return Number(parametros.id);
}

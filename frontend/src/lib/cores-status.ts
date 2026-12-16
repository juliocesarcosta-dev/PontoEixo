import type { StatusImovel } from "@/api";

/**
 * Cores dos status em formato hexadecimal, para o que não usa classes do
 * Tailwind (mapa, cena 3D, gráficos). Iguais às da EtiquetaStatus.
 */
export const COR_STATUS: Record<StatusImovel, string> = {
  ALUGADO: "#235c75", // potenza-600
  VAGO: "#e8a317", // âmbar
  EM_MANUTENCAO: "#7b8794", // cinza
};

import type { StatusImovel } from "@/api";
import { ROTULO_STATUS } from "@/lib/formatar";
import { cx } from "@/lib/classes";

/**
 * Cores dos status, usadas em todo o sistema:
 * alugado = Potenza (tudo certo), vago = âmbar (pede atenção: não rende),
 * em manutenção = neutro.
 */
const ESTILO: Record<StatusImovel, string> = {
  ALUGADO: "bg-potenza-50 text-potenza-700 ring-potenza-200",
  VAGO: "bg-amber-50 text-amber-800 ring-amber-200",
  EM_MANUTENCAO: "bg-slate-100 text-slate-700 ring-slate-200",
};

const MARCADOR: Record<StatusImovel, string> = {
  ALUGADO: "bg-potenza-600",
  VAGO: "bg-amber-500",
  EM_MANUTENCAO: "bg-slate-500",
};

export function EtiquetaStatus({ status }: { status: StatusImovel }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        ESTILO[status],
      )}
    >
      <span aria-hidden className={cx("size-1.5 rounded-full", MARCADOR[status])} />
      {ROTULO_STATUS[status]}
    </span>
  );
}

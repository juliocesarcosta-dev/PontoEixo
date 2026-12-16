import type { ReactNode } from "react";
import { cx } from "@/lib/classes";

type Props = {
  titulo?: ReactNode;
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Sem espaçamento interno: para tabelas que encostam na borda. */
  semEspaco?: boolean;
};

export function Secao({ titulo, acoes, children, className, semEspaco }: Props) {
  return (
    <section className={cx("rounded-lg border border-linha bg-white", className)}>
      {(titulo || acoes) && (
        <div className="flex items-center justify-between gap-3 border-b border-linha px-5 py-3">
          {titulo && <h2 className="text-[15px] font-semibold text-tinta">{titulo}</h2>}
          {acoes}
        </div>
      )}
      <div className={semEspaco ? undefined : "p-5"}>{children}</div>
    </section>
  );
}

/** Lista de pares rótulo/valor, para telas de detalhe. */
export function Dados({ itens }: { itens: Array<{ rotulo: string; valor: ReactNode }> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
      {itens.map((item) => (
        <div key={item.rotulo} className="min-w-0">
          <dt className="text-[13px] font-medium text-tinta-fraca">{item.rotulo}</dt>
          <dd className="mt-0.5 text-sm break-words text-tinta">{item.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

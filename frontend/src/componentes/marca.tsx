import { cx } from "@/lib/classes";

/**
 * Símbolo do PontoEixo: uma casa dividida ao meio pelo eixo, nas duas cores
 * da paleta (Potenza à esquerda, Vercelli à direita), com o ponto no centro.
 * Ponto + eixo também formam uma fechadura, o que lembra aluguel.
 */
export function SimboloMarca({ clara, className }: { clara?: boolean; className?: string }) {
  const esquerda = clara ? "#d9e4ef" : "#235c75";
  const direita = clara ? "#ffffff" : "#32608a";
  const fechadura = clara ? "#235c75" : "#ffffff";
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cx("shrink-0", className)}>
      <path d="M24 4.5 L44 20.2 V40.5 a3.5 3.5 0 0 1-3.5 3.5 H7.5 a3.5 3.5 0 0 1-3.5-3.5 V20.2 Z" fill={esquerda} />
      <path d="M24 4.5 L44 20.2 V40.5 a3.5 3.5 0 0 1-3.5 3.5 H24 Z" fill={direita} />
      <circle cx="24" cy="25.5" r="5.2" fill={fechadura} />
      <path d="M22.1 28.5 H25.9 L27 44 H21 Z" fill={fechadura} />
    </svg>
  );
}

export function Marca({ clara, className }: { clara?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <SimboloMarca clara={clara} className="size-8" />
      <span className={cx("text-lg font-bold tracking-tight", clara ? "text-white" : "text-tinta")}>PontoEixo</span>
    </span>
  );
}

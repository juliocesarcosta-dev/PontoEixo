import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/lib/classes";

type Variante = "primario" | "secundario" | "perigo" | "fantasma";
type Tamanho = "normal" | "pequeno";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variantes: Record<Variante, string> = {
  primario: "bg-vercelli-600 text-white hover:bg-vercelli-700 active:bg-vercelli-800",
  secundario: "border border-linha-forte bg-white text-tinta hover:bg-fundo",
  perigo: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  fantasma: "text-vercelli-700 hover:bg-vercelli-50",
};

const tamanhos: Record<Tamanho, string> = {
  normal: "h-10 px-4 text-sm",
  pequeno: "h-8 px-3 text-[13px]",
};

type Estilo = { variante?: Variante; tamanho?: Tamanho };

export function estiloDeBotao({ variante = "primario", tamanho = "normal" }: Estilo = {}) {
  return cx(base, variantes[variante], tamanhos[tamanho]);
}

type BotaoProps = ComponentProps<"button"> & Estilo & { carregando?: boolean };

export function Botao({ variante, tamanho, carregando, disabled, className, children, ...resto }: BotaoProps) {
  return (
    <button
      type="button"
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={cx(estiloDeBotao({ variante, tamanho }), className)}
      {...resto}
    >
      {carregando && (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  );
}

type BotaoLinkProps = ComponentProps<typeof Link> & Estilo;

export function BotaoLink({ variante, tamanho, className, ...resto }: BotaoLinkProps) {
  return <Link className={cx(estiloDeBotao({ variante, tamanho }), className)} {...resto} />;
}

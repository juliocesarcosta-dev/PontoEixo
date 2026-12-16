import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  titulo: ReactNode;
  descricao?: ReactNode;
  acoes?: ReactNode;
  voltar?: { href: string; rotulo: string };
};

export function CabecalhoPagina({ titulo, descricao, acoes, voltar }: Props) {
  return (
    <header className="mb-6">
      {voltar && (
        <Link
          href={voltar.href}
          className="mb-3 inline-flex items-center gap-1 text-[13px] font-medium text-tinta-suave hover:text-vercelli-700"
        >
          <ChevronLeft aria-hidden className="size-4" />
          {voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-tinta">{titulo}</h1>
          {descricao && <p className="mt-1 text-sm text-tinta-suave">{descricao}</p>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>
    </header>
  );
}

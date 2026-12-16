import type { ReactNode } from "react";
import { Marca } from "@/componentes/marca";

/** Login e cadastro: faixa da marca à esquerda, formulário à direita. */
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between bg-potenza-600 p-12 text-white lg:flex">
        <Marca clara />
        <div className="max-w-sm">
          <p className="text-3xl leading-tight font-semibold">Seus imóveis e inquilinos, organizados num só lugar.</p>
          <ul className="mt-8 space-y-3 text-[15px] text-potenza-100">
            <li>Quem mora em cada imóvel e desde quando</li>
            <li>O que está alugado, vago ou em manutenção</li>
            <li>Contratos, relatórios e backups no seu Google Drive</li>
          </ul>
        </div>
        <p className="text-xs text-potenza-200">PontoEixo</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Marca className="mb-10 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}

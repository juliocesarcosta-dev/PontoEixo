import type { ReactNode } from "react";
import { ErroApi } from "@/api";

export function Carregando({ linhas = 4 }: { linhas?: number }) {
  return (
    <div role="status" aria-label="Carregando" className="space-y-3 p-5">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="h-5 animate-pulse rounded bg-linha/70" style={{ width: `${90 - i * 12}%` }} />
      ))}
    </div>
  );
}

export function Vazio({ titulo, descricao, acao }: { titulo: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <p className="font-semibold text-tinta">{titulo}</p>
      {descricao && <p className="mt-1 max-w-sm text-sm text-tinta-suave">{descricao}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}

export function FalhaAoCarregar({ erro, tentarDeNovo }: { erro: unknown; tentarDeNovo?: () => void }) {
  const mensagem =
    erro instanceof ErroApi ? erro.message : "Não foi possível falar com o servidor. Ele está rodando?";
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
      <p className="font-semibold text-tinta">Não foi possível carregar</p>
      <p className="mt-1 max-w-md text-sm text-tinta-suave">{mensagem}</p>
      {tentarDeNovo && (
        <button
          type="button"
          onClick={tentarDeNovo}
          className="mt-4 text-sm font-semibold text-vercelli-700 hover:underline"
        >
          Tentar de novo
        </button>
      )}
    </div>
  );
}

/** Faixa de aviso dentro de formulários e páginas. */
export function Alerta({ tom = "erro", children }: { tom?: "erro" | "info" | "atencao"; children: ReactNode }) {
  const estilos = {
    erro: "border-red-200 bg-red-50 text-red-800",
    info: "border-vercelli-200 bg-vercelli-50 text-vercelli-800",
    atencao: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div role={tom === "erro" ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${estilos[tom]}`}>
      {children}
    </div>
  );
}

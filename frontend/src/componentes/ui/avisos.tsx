"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "@/lib/classes";

type Aviso = { id: number; mensagem: string; tom: "sucesso" | "erro" };
type Avisar = (mensagem: string, tom?: Aviso["tom"]) => void;

const ContextoDeAvisos = createContext<Avisar>(() => {});

/** Avisos curtos no canto da tela, que somem sozinhos depois de alguns segundos. */
export function ProvedorDeAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const remover = useCallback((id: number) => setAvisos((atuais) => atuais.filter((a) => a.id !== id)), []);

  const avisar = useCallback<Avisar>(
    (mensagem, tom = "sucesso") => {
      const id = Date.now() + Math.random();
      setAvisos((atuais) => [...atuais.slice(-2), { id, mensagem, tom }]);
      setTimeout(() => remover(id), tom === "erro" ? 7000 : 4000);
    },
    [remover],
  );

  return (
    <ContextoDeAvisos.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex w-80 flex-col gap-2">
        {avisos.map((aviso) => (
          <div
            key={aviso.id}
            role={aviso.tom === "erro" ? "alert" : "status"}
            className={cx(
              "flex items-start gap-3 rounded-md border bg-white px-4 py-3 text-sm shadow-lg",
              aviso.tom === "erro" ? "border-red-200 border-l-4 border-l-red-600" : "border-linha border-l-4 border-l-potenza-600",
            )}
          >
            <p className="flex-1 text-tinta">{aviso.mensagem}</p>
            <button
              type="button"
              onClick={() => remover(aviso.id)}
              aria-label="Fechar aviso"
              className="text-tinta-fraca hover:text-tinta"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ContextoDeAvisos.Provider>
  );
}

export function useAvisos() {
  return useContext(ContextoDeAvisos);
}

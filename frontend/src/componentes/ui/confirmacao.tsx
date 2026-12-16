"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Botao } from "./botao";

type Props = {
  aberto: boolean;
  titulo: string;
  children: ReactNode;
  rotuloConfirmar: string;
  perigoso?: boolean;
  carregando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

/**
 * Diálogo de confirmação com o <dialog> nativo: já traz foco preso dentro,
 * fechamento com Esc e fundo escurecido, sem biblioteca.
 */
export function Confirmacao({
  aberto,
  titulo,
  children,
  rotuloConfirmar,
  perigoso,
  carregando,
  onConfirmar,
  onCancelar,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (aberto && !elemento.open) elemento.showModal();
    if (!aberto && elemento.open) elemento.close();
  }, [aberto]);

  return (
    <dialog
      ref={dialogo}
      onCancel={(evento) => {
        evento.preventDefault();
        if (!carregando) onCancelar();
      }}
      className="m-auto w-full max-w-md rounded-lg border border-linha bg-white p-0 text-tinta shadow-xl backdrop:bg-tinta/40"
    >
      <div className="p-6">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <div className="mt-2 text-sm text-tinta-suave">{children}</div>
      </div>
      <div className="flex justify-end gap-2 border-t border-linha bg-fundo/60 px-6 py-3">
        <Botao variante="secundario" onClick={onCancelar} disabled={carregando}>
          Cancelar
        </Botao>
        <Botao variante={perigoso ? "perigo" : "primario"} onClick={onConfirmar} carregando={carregando}>
          {rotuloConfirmar}
        </Botao>
      </div>
    </dialog>
  );
}

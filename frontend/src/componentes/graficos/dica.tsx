"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";

/**
 * Tooltip dos gráficos: segue o ponteiro (ou o elemento focado pelo teclado).
 * O valor vem primeiro e em destaque; o nome da série vem depois.
 */
export type ConteudoDaDica = { titulo: string; linhas: Array<{ cor: string; rotulo: string; valor: string }> };

export function useDica() {
  const area = useRef<HTMLDivElement>(null);
  const [dica, setDica] = useState<(ConteudoDaDica & { x: number; y: number }) | null>(null);

  const mostrar = useCallback(
    (conteudo: ConteudoDaDica, evento: { clientX: number; clientY: number } | HTMLElement) => {
      const caixa = area.current?.getBoundingClientRect();
      if (!caixa) return;
      let x: number;
      let y: number;
      if (evento instanceof HTMLElement) {
        const alvo = evento.getBoundingClientRect();
        x = alvo.left + alvo.width / 2 - caixa.left;
        y = alvo.top - caixa.top;
      } else {
        x = evento.clientX - caixa.left;
        y = evento.clientY - caixa.top;
      }
      setDica({ ...conteudo, x, y });
    },
    [],
  );

  const esconder = useCallback(() => setDica(null), []);

  const elemento: ReactNode = dica && (
    <div
      role="status"
      className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-md border border-linha bg-white px-3 py-2 shadow-lg"
      style={{ left: dica.x, top: dica.y }}
    >
      <p className="mb-1 text-xs text-tinta-fraca">{dica.titulo}</p>
      {dica.linhas.map((linha) => (
        <p key={linha.rotulo} className="flex items-center gap-2 text-[13px] whitespace-nowrap">
          <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: linha.cor }} />
          <span className="numeros font-semibold text-tinta">{linha.valor}</span>
          <span className="text-tinta-suave">{linha.rotulo}</span>
        </p>
      ))}
    </div>
  );

  return { area, mostrar, esconder, elemento };
}

/** Atributos para uma marca do gráfico responder a mouse e teclado. */
export function interativo(
  conteudo: ConteudoDaDica,
  mostrar: ReturnType<typeof useDica>["mostrar"],
  esconder: () => void,
) {
  return {
    tabIndex: 0,
    "aria-label": `${conteudo.titulo}: ${conteudo.linhas.map((l) => `${l.rotulo} ${l.valor}`).join(", ")}`,
    onPointerMove: (e: React.PointerEvent) => mostrar(conteudo, e),
    onPointerLeave: esconder,
    onFocus: (e: React.FocusEvent<HTMLElement>) => mostrar(conteudo, e.currentTarget),
    onBlur: esconder,
  };
}

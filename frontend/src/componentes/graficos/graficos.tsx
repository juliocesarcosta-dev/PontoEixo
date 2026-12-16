"use client";

import type { ReactNode } from "react";
import { interativo, useDica } from "./dica";

/* Especificações fixas: barras de até 24px, ponta arredondada de 4px e base reta,
   2px de espaço entre partes que se encostam, grade fina e discreta. */

const COR_SERIE = "#32608a"; // vercelli-600: série única

/* ---------------- Barras horizontais (uma série) ---------------- */

export type ItemDeBarra = { rotulo: string; valor: number; formatado: string };

export function BarrasHorizontais({ itens, nomeDaSerie }: { itens: ItemDeBarra[]; nomeDaSerie: string }) {
  const { area, mostrar, esconder, elemento } = useDica();
  const maximo = Math.max(...itens.map((i) => i.valor), 0) || 1;

  return (
    <div ref={area} className="relative">
      <ul className="space-y-3">
        {itens.map((item) => (
          <li key={item.rotulo} className="grid grid-cols-[minmax(6rem,9rem)_minmax(0,1fr)] items-center gap-3">
            <span className="truncate text-[13px] text-tinta-suave" title={item.rotulo}>
              {item.rotulo}
            </span>
            <span className="flex items-center gap-2">
              <span
                {...interativo(
                  { titulo: item.rotulo, linhas: [{ cor: COR_SERIE, rotulo: nomeDaSerie, valor: item.formatado }] },
                  mostrar,
                  esconder,
                )}
                className="block h-5 max-h-6 rounded-r-[4px] outline-offset-2 transition-[filter] hover:brightness-110 focus-visible:brightness-110"
                style={{
                  width: `${Math.max((item.valor / maximo) * 100, item.valor > 0 ? 1.5 : 0)}%`,
                  background: COR_SERIE,
                }}
              />
              <span className="numeros text-[13px] font-semibold whitespace-nowrap text-tinta">{item.formatado}</span>
            </span>
          </li>
        ))}
      </ul>
      {elemento}
    </div>
  );
}

/* ---------------- Barras empilhadas (partes por categoria) ---------------- */

export type Serie = { chave: string; rotulo: string; cor: string };
export type LinhaEmpilhada = { rotulo: string; valores: Record<string, number> };

export function BarrasEmpilhadas({
  linhas,
  series,
  formatar = String,
}: {
  linhas: LinhaEmpilhada[];
  series: Serie[];
  formatar?: (valor: number) => string;
}) {
  const { area, mostrar, esconder, elemento } = useDica();
  const totais = linhas.map((l) => series.reduce((soma, s) => soma + (l.valores[s.chave] ?? 0), 0));
  const maximo = Math.max(...totais, 0) || 1;

  return (
    <div ref={area} className="relative">
      <Legenda series={series} />
      <ul className="mt-4 space-y-3">
        {linhas.map((linha, i) => (
          <li key={linha.rotulo} className="grid grid-cols-[minmax(6rem,9rem)_minmax(0,1fr)] items-center gap-3">
            <span className="truncate text-[13px] text-tinta-suave" title={linha.rotulo}>
              {linha.rotulo}
            </span>
            <span className="flex items-center gap-2">
              <span className="flex h-5 gap-0.5" style={{ width: `${(totais[i] / maximo) * 100}%` }}>
                {series
                  .filter((s) => (linha.valores[s.chave] ?? 0) > 0)
                  .map((s, indice, visiveis) => (
                    <span
                      key={s.chave}
                      {...interativo(
                        {
                          titulo: linha.rotulo,
                          linhas: series.map((serie) => ({
                            cor: serie.cor,
                            rotulo: serie.rotulo,
                            valor: formatar(linha.valores[serie.chave] ?? 0),
                          })),
                        },
                        mostrar,
                        esconder,
                      )}
                      className={
                        "block h-full outline-offset-2 transition-[filter] hover:brightness-110 focus-visible:brightness-110 " +
                        (indice === visiveis.length - 1 ? "rounded-r-[4px]" : "")
                      }
                      style={{ flexGrow: linha.valores[s.chave], flexBasis: 0, background: s.cor }}
                    />
                  ))}
              </span>
              <span className="numeros text-[13px] font-semibold whitespace-nowrap text-tinta">
                {formatar(totais[i])}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {elemento}
    </div>
  );
}

/* ---------------- Barra segmentada (um todo dividido em partes) ---------------- */

export function BarraSegmentada({
  partes,
  formatar = String,
}: {
  partes: Array<Serie & { valor: number }>;
  formatar?: (valor: number) => string;
}) {
  const { area, mostrar, esconder, elemento } = useDica();
  const total = partes.reduce((soma, p) => soma + p.valor, 0);

  return (
    <div ref={area} className="relative">
      <div className="flex h-6 gap-0.5 overflow-hidden rounded-[4px] bg-linha">
        {partes
          .filter((p) => p.valor > 0)
          .map((parte) => (
            <span
              key={parte.chave}
              {...interativo(
                {
                  titulo: parte.rotulo,
                  linhas: [
                    {
                      cor: parte.cor,
                      rotulo: `${Math.round((parte.valor / total) * 100)}% do total`,
                      valor: formatar(parte.valor),
                    },
                  ],
                },
                mostrar,
                esconder,
              )}
              className="block h-full outline-offset-[-2px] transition-[filter] hover:brightness-110 focus-visible:brightness-110"
              style={{ flexGrow: parte.valor, flexBasis: 0, background: parte.cor }}
            />
          ))}
      </div>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
        {partes.map((parte) => (
          <div key={parte.chave}>
            <dt className="flex items-center gap-2 text-[13px] whitespace-nowrap text-tinta-suave">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ background: parte.cor }} />
              {parte.rotulo}
            </dt>
            <dd className="numeros mt-0.5 text-lg font-semibold text-tinta">
              {formatar(parte.valor)}
              <span className="ml-1.5 text-[13px] font-normal text-tinta-fraca">
                {total ? Math.round((parte.valor / total) * 100) : 0}%
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {elemento}
    </div>
  );
}

/* ---------------- Colunas (série no tempo) ---------------- */

export function Colunas({
  itens,
  nomeDaSerie,
  altura = 180,
}: {
  itens: Array<{ rotulo: string; rotuloLongo: string; valor: number }>;
  nomeDaSerie: string;
  altura?: number;
}) {
  const { area, mostrar, esconder, elemento } = useDica();
  const maximo = Math.max(...itens.map((i) => i.valor), 0);
  // Escala com números redondos: 0, metade e topo.
  const topo = Math.max(2, Math.ceil(maximo / 2) * 2);
  const marcas = [topo, topo / 2, 0];
  // Rótulo só no pico, e só se ele for único (empates ficam para o eixo e a dica).
  const picos = itens.filter((i) => i.valor === maximo && maximo > 0).length;
  const indiceDoMaior = picos === 1 ? itens.findIndex((i) => i.valor === maximo) : -1;

  return (
    <div ref={area} className="relative">
      <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2">
        <div className="relative" style={{ height: altura }}>
          {marcas.map((m) => (
            <span
              key={m}
              className="numeros absolute right-0 -translate-y-1/2 text-[11px] text-tinta-fraca"
              style={{ top: `${(1 - m / topo) * 100}%` }}
            >
              {m}
            </span>
          ))}
        </div>
        <div className="relative" style={{ height: altura }}>
          {marcas.map((m) => (
            <span
              key={m}
              className="absolute inset-x-0 border-t border-linha"
              style={{ top: `${(1 - m / topo) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end justify-around gap-0.5">
            {itens.map((item, i) => (
              <div key={item.rotuloLongo} className="flex h-full flex-1 flex-col items-center justify-end">
                {i === indiceDoMaior && (
                  <span className="numeros mb-1 text-[12px] font-semibold text-tinta">{item.valor}</span>
                )}
                <span
                  {...interativo(
                    {
                      titulo: item.rotuloLongo,
                      linhas: [{ cor: COR_SERIE, rotulo: nomeDaSerie, valor: String(item.valor) }],
                    },
                    mostrar,
                    esconder,
                  )}
                  className="block w-full max-w-6 rounded-t-[4px] outline-offset-2 transition-[filter] hover:brightness-110 focus-visible:brightness-110"
                  style={{
                    height: `${(item.valor / topo) * 100}%`,
                    minHeight: item.valor > 0 ? 3 : 0,
                    background: COR_SERIE,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 ml-[2.25rem] flex justify-around">
        {itens.map((item) => (
          <span key={item.rotuloLongo} className="flex-1 text-center text-[11px] text-tinta-fraca">
            {item.rotulo}
          </span>
        ))}
      </div>
      {elemento}
    </div>
  );
}

/* ---------------- Peças comuns ---------------- */

export function Legenda({ series }: { series: Serie[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1">
      {series.map((s) => (
        <li key={s.chave} className="flex items-center gap-2 text-[13px] text-tinta-suave">
          <span aria-hidden className="size-2.5 rounded-sm" style={{ background: s.cor }} />
          {s.rotulo}
        </li>
      ))}
    </ul>
  );
}

/** Os mesmos números do gráfico, em tabela: nada fica só na cor ou só no hover. */
export function DadosEmTabela({ cabecalho, linhas }: { cabecalho: string[]; linhas: ReactNode[][] }) {
  return (
    <details className="mt-4 text-[13px]">
      <summary className="cursor-pointer font-semibold text-vercelli-700 select-none hover:underline">
        Ver dados em tabela
      </summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {cabecalho.map((c, i) => (
                <th
                  key={c}
                  className={
                    "border-b border-linha py-1.5 font-semibold text-tinta-suave " + (i ? "text-right" : "text-left")
                  }
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, i) => (
              <tr key={i}>
                {linha.map((celula, j) => (
                  <td key={j} className={"numeros border-b border-linha py-1.5 " + (j ? "text-right" : "text-left")}>
                    {celula}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Indicador em destaque (stat tile). */
export function Indicador({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="rounded-lg border border-linha bg-white p-5">
      <p className="text-[13px] font-medium text-tinta-suave">{rotulo}</p>
      <p className="numeros mt-1 text-2xl font-semibold tracking-tight text-tinta">{valor}</p>
      {detalhe && <p className="mt-1 text-[13px] text-tinta-fraca">{detalhe}</p>}
    </div>
  );
}

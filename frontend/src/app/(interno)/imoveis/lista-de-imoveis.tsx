"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Box, List, Map as IconeMapa, Plus } from "lucide-react";
import { chaves, imoveisApi, type Imovel, type StatusImovel } from "@/api";
import { MapaDeImoveis } from "@/componentes/mapa";
import { CenaDeImoveis } from "@/componentes/tres";
import { BotaoLink } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { EtiquetaStatus } from "@/componentes/ui/etiqueta-status";
import { Carregando, FalhaAoCarregar, Vazio } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { Tabela, Td, Th, Tr } from "@/componentes/ui/tabela";
import { COR_STATUS } from "@/lib/cores-status";
import { ROTULO_STATUS, ROTULO_TIPO_IMOVEL, moeda } from "@/lib/formatar";
import { cx } from "@/lib/classes";

const FILTROS: Array<{ status?: StatusImovel; rotulo: string }> = [
  { rotulo: "Todos" },
  { status: "ALUGADO", rotulo: "Alugados" },
  { status: "VAGO", rotulo: "Vagos" },
  { status: "EM_MANUTENCAO", rotulo: "Em manutenção" },
];

const VISOES = [
  { valor: "lista", rotulo: "Lista", icone: List },
  { valor: "mapa", rotulo: "Mapa", icone: IconeMapa },
  { valor: "3d", rotulo: "3D", icone: Box },
] as const;

type Visao = (typeof VISOES)[number]["valor"];

export function ListaDeImoveis() {
  const caminho = usePathname();
  const parametros = useSearchParams();
  const filtro = FILTROS.find((f) => f.status === parametros.get("status"))?.status;
  const visao: Visao = VISOES.find((v) => v.valor === parametros.get("visao"))?.valor ?? "lista";

  /** Monta o link mantendo o filtro e a visão atuais (a lista é o padrão e não vai para a URL). */
  const link = (mudancas: { status?: StatusImovel | null; visao?: Visao }) => {
    const novo = new URLSearchParams();
    const status = mudancas.status === undefined ? filtro : mudancas.status;
    const v = mudancas.visao ?? visao;
    if (status) novo.set("status", status);
    if (v !== "lista") novo.set("visao", v);
    const consulta = novo.toString();
    return consulta ? `${caminho}?${consulta}` : caminho;
  };

  const imoveis = useQuery({ queryKey: chaves.imoveis.lista(filtro), queryFn: () => imoveisApi.listar(filtro) });

  return (
    <>
      <CabecalhoPagina
        titulo="Imóveis"
        acoes={
          <>
            <nav aria-label="Forma de visualizar" className="flex rounded-md border border-linha-forte bg-white p-0.5">
              {VISOES.map(({ valor, rotulo, icone: Icone }) => (
                <Link
                  key={valor}
                  href={link({ visao: valor })}
                  aria-current={visao === valor ? "page" : undefined}
                  className={cx(
                    "flex h-8 items-center gap-1.5 rounded px-3 text-[13px] font-semibold transition-colors",
                    visao === valor ? "bg-vercelli-600 text-white" : "text-tinta-suave hover:bg-fundo hover:text-tinta",
                  )}
                >
                  <Icone aria-hidden className="size-4" />
                  {rotulo}
                </Link>
              ))}
            </nav>
            <BotaoLink href="/imoveis/novo">
              <Plus aria-hidden className="size-4" />
              Novo imóvel
            </BotaoLink>
          </>
        }
      />

      {/* O filtro fica na URL: dá para recarregar a página ou compartilhar o link. */}
      <nav
        aria-label="Filtrar por status"
        className="mb-4 flex gap-1 overflow-x-auto border-b border-linha [scrollbar-width:none]"
      >
        {FILTROS.map(({ status, rotulo }) => {
          const ativo = status === filtro;
          return (
            <Link
              key={rotulo}
              href={link({ status: status ?? null })}
              aria-current={ativo ? "page" : undefined}
              className={cx(
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap",
                ativo
                  ? "border-vercelli-600 text-vercelli-700"
                  : "border-transparent text-tinta-suave hover:text-tinta",
              )}
            >
              {rotulo}
            </Link>
          );
        })}
      </nav>

      <Secao semEspaco>
        {imoveis.isPending ? (
          <Carregando />
        ) : imoveis.isError ? (
          <FalhaAoCarregar erro={imoveis.error} tentarDeNovo={() => imoveis.refetch()} />
        ) : imoveis.data.length === 0 ? (
          filtro ? (
            <Vazio titulo="Nenhum imóvel com esse status" />
          ) : (
            <Vazio
              titulo="Nenhum imóvel cadastrado"
              descricao="Cadastre os imóveis que você aluga para acompanhar quem mora em cada um."
              acao={<BotaoLink href="/imoveis/novo">Cadastrar imóvel</BotaoLink>}
            />
          )
        ) : visao === "mapa" ? (
          <VisaoMapa imoveis={imoveis.data} />
        ) : visao === "3d" ? (
          <Visao3D imoveis={imoveis.data} />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <Th>Imóvel</Th>
                <Th className="hidden sm:table-cell">Localização</Th>
                <Th className="text-right">Aluguel</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {imoveis.data.map((imovel) => (
                <Tr key={imovel.id}>
                  <Td>
                    <Link
                      href={`/imoveis/${imovel.id}`}
                      className="font-semibold text-tinta hover:text-vercelli-700 hover:underline"
                    >
                      {imovel.apelido}
                    </Link>
                    <p className="text-[13px] text-tinta-fraca">
                      {ROTULO_TIPO_IMOVEL[imovel.tipo]}
                      <span className="sm:hidden"> · {imovel.endereco.bairro}</span>
                    </p>
                  </Td>
                  <Td className="hidden text-tinta-suave sm:table-cell">
                    {imovel.endereco.bairro}
                    <p className="text-[13px] text-tinta-fraca">
                      {imovel.endereco.cidade}/{imovel.endereco.uf}
                    </p>
                  </Td>
                  <Td className="numeros text-right">{moeda(imovel.valorAluguel)}</Td>
                  <Td>
                    <EtiquetaStatus status={imovel.status} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Secao>
    </>
  );
}

function VisaoMapa({ imoveis }: { imoveis: Imovel[] }) {
  const semLocalizacao = imoveis.filter((imovel) => !imovel.localizacao);
  return (
    <>
      <div className="h-[min(65vh,560px)] overflow-hidden rounded-t-lg">
        <MapaDeImoveis imoveis={imoveis} />
      </div>
      <Legenda />
      {semLocalizacao.length > 0 && (
        <div className="border-t border-linha px-5 py-3 text-[13px] text-tinta-suave">
          <span className="font-semibold text-tinta">
            {semLocalizacao.length} {semLocalizacao.length === 1 ? "imóvel sem localização" : "imóveis sem localização"}
            :
          </span>{" "}
          {semLocalizacao.map((imovel, i) => (
            <span key={imovel.id}>
              {i > 0 && ", "}
              <Link href={`/imoveis/${imovel.id}/editar`} className="font-medium text-vercelli-700 hover:underline">
                {imovel.apelido}
              </Link>
            </span>
          ))}
          . Edite para marcar no mapa.
        </div>
      )}
    </>
  );
}

function Visao3D({ imoveis }: { imoveis: Imovel[] }) {
  return (
    <>
      <div className="relative h-[min(65vh,560px)] overflow-hidden rounded-t-lg">
        <CenaDeImoveis imoveis={imoveis} />
        <p className="pointer-events-none absolute top-3 left-4 text-xs text-tinta-suave">
          Arraste para girar · role para aproximar · clique num imóvel para abrir
        </p>
      </div>
      <Legenda comTipos />
    </>
  );
}

function Legenda({ comTipos }: { comTipos?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-linha px-5 py-3 text-[13px] text-tinta-suave">
      {(["ALUGADO", "VAGO", "EM_MANUTENCAO"] as const).map((status) => (
        <span key={status} className="inline-flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-sm" style={{ background: COR_STATUS[status] }} />
          {ROTULO_STATUS[status]}
        </span>
      ))}
      {comTipos && (
        <span className="text-tinta-fraca sm:ml-auto">O formato de cada maquete indica o tipo do imóvel.</span>
      )}
    </div>
  );
}

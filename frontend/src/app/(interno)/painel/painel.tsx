"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { chaves, driveApi, imoveisApi, type Imovel, type ResumoImoveis } from "@/api";
import { BotaoLink } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Alerta, Carregando, FalhaAoCarregar, Vazio } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { ROTULO_TIPO_IMOVEL, moeda } from "@/lib/formatar";

export function Painel() {
  // Tudo sai de uma lista só, para os números e as listas nunca discordarem.
  const imoveis = useQuery({ queryKey: chaves.imoveis.lista(), queryFn: () => imoveisApi.listar(), staleTime: 0 });
  const drive = useQuery({ queryKey: chaves.drive, queryFn: driveApi.status });

  const vagos = imoveis.data?.filter((imovel) => imovel.status === "VAGO") ?? [];
  const emManutencao = imoveis.data?.filter((imovel) => imovel.status === "EM_MANUTENCAO") ?? [];
  const alugados = imoveis.data?.filter((imovel) => imovel.status === "ALUGADO") ?? [];
  const receitaMensal = alugados.reduce((total, imovel) => total + (imovel.valorAluguel ?? 0), 0);
  const resumo: ResumoImoveis = {
    total: imoveis.data?.length ?? 0,
    alugados: alugados.length,
    vagos: vagos.length,
    emManutencao: emManutencao.length,
  };

  return (
    <>
      <CabecalhoPagina titulo="Painel" descricao="Como estão seus imóveis hoje." />

      {drive.data?.disponivel && !drive.data.conectado && (
        <div className="mb-6">
          <Alerta tom="info">
            Conecte seu Google Drive para guardar contratos, relatórios e backups.{" "}
            <Link href="/configuracoes" className="font-semibold underline">
              Conectar agora
            </Link>
          </Alerta>
        </div>
      )}

      <Secao className="mb-6">
        {imoveis.isPending ? (
          <Carregando linhas={2} />
        ) : imoveis.isError ? (
          <FalhaAoCarregar erro={imoveis.error} tentarDeNovo={() => imoveis.refetch()} />
        ) : resumo.total === 0 ? (
          <Vazio
            titulo="Nenhum imóvel cadastrado"
            descricao="Cadastre seu primeiro imóvel para acompanhar a ocupação por aqui."
            acao={<BotaoLink href="/imoveis/novo">Cadastrar imóvel</BotaoLink>}
          />
        ) : (
          <Ocupacao resumo={resumo} receitaMensal={receitaMensal} />
        )}
      </Secao>

      {resumo.total > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <ListaDeAtencao
            titulo="Vagos"
            descricao="Imóveis sem inquilino, que não estão gerando aluguel."
            imoveis={vagos}
            vazio="Nenhum imóvel vago."
            href="/imoveis?status=VAGO"
          />
          <ListaDeAtencao
            titulo="Em manutenção"
            descricao="Não podem receber inquilinos até sair da manutenção."
            imoveis={emManutencao}
            vazio="Nenhum imóvel em manutenção."
            href="/imoveis?status=EM_MANUTENCAO"
          />
        </div>
      )}
    </>
  );
}

/** Barra com a proporção de cada status e os números ao lado. */
function Ocupacao({ resumo, receitaMensal }: { resumo: ResumoImoveis; receitaMensal: number }) {
  const percentual = (valor: number) => (resumo.total ? (valor / resumo.total) * 100 : 0);
  const taxaDeOcupacao = Math.round(percentual(resumo.alugados));

  const partes = [
    { rotulo: "Alugados", valor: resumo.alugados, cor: "bg-potenza-600" },
    { rotulo: "Vagos", valor: resumo.vagos, cor: "bg-amber-400" },
    { rotulo: "Em manutenção", valor: resumo.emManutencao, cor: "bg-slate-400" },
  ];

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-12">
      <div className="shrink-0">
        <p className="text-[13px] font-medium text-tinta-suave">Ocupação</p>
        <p className="numeros text-4xl font-bold tracking-tight text-tinta">{taxaDeOcupacao}%</p>
        <p className="numeros text-sm text-tinta-suave">
          {resumo.alugados} de {resumo.total} {resumo.total === 1 ? "imóvel" : "imóveis"}
        </p>
      </div>

      <div className="flex-1">
        <div
          className="flex h-3 overflow-hidden rounded-full bg-linha"
          role="img"
          aria-label={partes.map((p) => `${p.rotulo}: ${p.valor}`).join(", ")}
        >
          {partes.map((parte) =>
            parte.valor > 0 ? (
              <div key={parte.rotulo} className={parte.cor} style={{ width: `${percentual(parte.valor)}%` }} />
            ) : null,
          )}
        </div>
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
          {partes.map((parte) => (
            <div key={parte.rotulo}>
              <dt className="flex items-center gap-2 text-[13px] whitespace-nowrap text-tinta-suave">
                <span aria-hidden className={`size-2.5 rounded-sm ${parte.cor}`} />
                {parte.rotulo}
              </dt>
              <dd className="numeros mt-0.5 text-xl font-semibold">{parte.valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="shrink-0 border-linha lg:border-l lg:pl-12">
        <p className="text-[13px] font-medium text-tinta-suave">Aluguel mensal</p>
        <p className="numeros text-2xl font-bold tracking-tight">{moeda(receitaMensal)}</p>
        <p className="text-[13px] text-tinta-fraca">soma dos imóveis alugados</p>
      </div>
    </div>
  );
}

type ListaProps = {
  titulo: string;
  descricao: string;
  imoveis: Imovel[];
  vazio: string;
  href: string;
};

function ListaDeAtencao({ titulo, descricao, imoveis, vazio, href }: ListaProps) {
  return (
    <Secao
      semEspaco
      titulo={
        <span>
          {titulo} <span className="numeros font-normal text-tinta-fraca">({imoveis.length})</span>
        </span>
      }
      acoes={
        imoveis.length > 0 && (
          <Link href={href} className="text-[13px] font-semibold text-vercelli-700 hover:underline">
            Ver todos
          </Link>
        )
      }
    >
      <p className="border-b border-linha px-5 py-2.5 text-[13px] text-tinta-suave">{descricao}</p>
      {imoveis.length === 0 ? (
        <p className="px-5 py-6 text-sm text-tinta-fraca">{vazio}</p>
      ) : (
        <ul>
          {imoveis.slice(0, 6).map((imovel) => (
            <li key={imovel.id} className="border-b border-linha last:border-b-0">
              <Link href={`/imoveis/${imovel.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-vercelli-50/40">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{imovel.apelido}</span>
                  <span className="block truncate text-[13px] text-tinta-fraca">
                    {ROTULO_TIPO_IMOVEL[imovel.tipo]} · {imovel.endereco.bairro}, {imovel.endereco.cidade}
                  </span>
                </span>
                <span className="numeros shrink-0 text-sm text-tinta-suave">{moeda(imovel.valorAluguel)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Secao>
  );
}

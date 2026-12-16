"use client";

import { useQuery } from "@tanstack/react-query";
import { chaves, imoveisApi, inquilinosApi } from "@/api";
import {
  BarraSegmentada,
  BarrasEmpilhadas,
  Colunas,
  DadosEmTabela,
  Indicador,
  type Serie,
} from "@/componentes/graficos/graficos";
import { BotaoLink } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Carregando, FalhaAoCarregar, Vazio } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { COR_STATUS } from "@/lib/cores-status";
import { ROTULO_STATUS, ROTULO_TIPO_IMOVEL, moeda } from "@/lib/formatar";
import { calcularIndicadores } from "@/lib/indicadores";

const SERIES_STATUS: Serie[] = (["ALUGADO", "VAGO", "EM_MANUTENCAO"] as const).map((status) => ({
  chave: status,
  rotulo: ROTULO_STATUS[status],
  cor: COR_STATUS[status],
}));

const SERIES_RECEITA: Serie[] = [
  { chave: "recebido", rotulo: "Recebido (alugados)", cor: COR_STATUS.ALUGADO },
  { chave: "parado", rotulo: "Parado (vagos)", cor: COR_STATUS.VAGO },
  { chave: "manutencao", rotulo: "Em manutenção", cor: COR_STATUS.EM_MANUTENCAO },
];

const moedaCurta = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function meses(valor: number | null) {
  if (valor === null) return "—";
  const arredondado = Math.round(valor);
  if (arredondado < 1) return "menos de 1 mês";
  return `${arredondado} ${arredondado === 1 ? "mês" : "meses"}`;
}

export function Indicadores() {
  const imoveis = useQuery({ queryKey: chaves.imoveis.lista(), queryFn: () => imoveisApi.listar() });
  const inquilinos = useQuery({ queryKey: chaves.inquilinos.lista(), queryFn: () => inquilinosApi.listar() });

  const cabecalho = (
    <CabecalhoPagina titulo="Indicadores" descricao="Ocupação, receita e inquilinos da sua carteira." />
  );

  if (imoveis.isPending || inquilinos.isPending) {
    return (
      <>
        {cabecalho}
        <Secao semEspaco>
          <Carregando linhas={6} />
        </Secao>
      </>
    );
  }
  if (imoveis.isError || inquilinos.isError) {
    return (
      <>
        {cabecalho}
        <Secao>
          <FalhaAoCarregar
            erro={imoveis.error ?? inquilinos.error}
            tentarDeNovo={() => {
              imoveis.refetch();
              inquilinos.refetch();
            }}
          />
        </Secao>
      </>
    );
  }
  if (imoveis.data.length === 0) {
    return (
      <>
        {cabecalho}
        <Secao>
          <Vazio
            titulo="Ainda não há o que medir"
            descricao="Cadastre seus imóveis e inquilinos para ver os indicadores."
            acao={<BotaoLink href="/imoveis/novo">Cadastrar imóvel</BotaoLink>}
          />
        </Secao>
      </>
    );
  }

  const k = calcularIndicadores(imoveis.data, inquilinos.data);
  const receitaPotencial = k.receitaMensal + k.receitaParada;

  return (
    <>
      {cabecalho}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo="Taxa de ocupação"
          valor={`${Math.round(k.taxaDeOcupacao * 100)}%`}
          detalhe={`${k.alugados} de ${k.alugados + k.vagos} disponíveis para aluguel`}
        />
        <Indicador
          rotulo="Aluguel recebido por mês"
          valor={moeda(k.receitaMensal)}
          detalhe={`${k.alugados} imóveis alugados`}
        />
        <Indicador
          rotulo="Aluguel parado por mês"
          valor={moeda(k.receitaParada)}
          detalhe={k.vagos ? `${k.vagos} ${k.vagos === 1 ? "imóvel vago" : "imóveis vagos"}` : "Nenhum imóvel vago"}
        />
        <Indicador
          rotulo="Tempo médio de casa"
          valor={meses(k.permanenciaMediaEmMeses)}
          detalhe={`${k.moradores} ${k.moradores === 1 ? "inquilino morando" : "inquilinos morando"}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Secao titulo="Aluguel mensal da carteira">
          <p className="mb-4 text-[13px] text-tinta-suave">
            Para onde vai o aluguel cadastrado: o que entra hoje, o que está parado em imóveis vagos e o que está em
            imóveis em manutenção. Com os vagos alugados, entrariam {moeda(receitaPotencial)} por mês.
          </p>
          <BarraSegmentada
            formatar={moedaCurta}
            partes={[
              { ...SERIES_RECEITA[0], valor: k.receitaMensal },
              { ...SERIES_RECEITA[1], valor: k.receitaParada },
              { ...SERIES_RECEITA[2], valor: k.receitaEmManutencao },
            ]}
          />
        </Secao>

        <Secao titulo="Aluguel por tipo de imóvel">
          <BarrasEmpilhadas
            series={SERIES_RECEITA}
            formatar={moedaCurta}
            linhas={k.porTipo.map((t) => ({
              rotulo: ROTULO_TIPO_IMOVEL[t.tipo],
              valores: { recebido: t.recebido, parado: t.parado, manutencao: t.manutencao },
            }))}
          />
          <DadosEmTabela
            cabecalho={["Tipo", "Recebido", "Parado", "Em manutenção"]}
            linhas={k.porTipo.map((t) => [
              ROTULO_TIPO_IMOVEL[t.tipo],
              moeda(t.recebido),
              moeda(t.parado),
              moeda(t.manutencao),
            ])}
          />
        </Secao>

        <Secao titulo="Imóveis por cidade">
          <BarrasEmpilhadas
            series={SERIES_STATUS}
            linhas={k.porCidade.map((c) => ({ rotulo: c.cidade, valores: c.valores }))}
          />
          <DadosEmTabela
            cabecalho={["Cidade", "Alugados", "Vagos", "Em manutenção"]}
            linhas={k.porCidade.map((c) => [c.cidade, c.valores.ALUGADO, c.valores.VAGO, c.valores.EM_MANUTENCAO])}
          />
        </Secao>

        <Secao titulo="Entrada dos inquilinos atuais">
          <p className="mb-4 text-[13px] text-tinta-suave">
            Mês em que cada inquilino que mora hoje entrou, nos últimos 12 meses.
          </p>
          <Colunas itens={k.entradas} nomeDaSerie="inquilinos entraram" />
          <DadosEmTabela cabecalho={["Mês", "Entradas"]} linhas={k.entradas.map((e) => [e.rotuloLongo, e.valor])} />
        </Secao>
      </div>
    </>
  );
}

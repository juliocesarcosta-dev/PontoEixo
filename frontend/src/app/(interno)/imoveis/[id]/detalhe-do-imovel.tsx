"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, Wrench } from "lucide-react";
import { chaves, ErroApi, imoveisApi, inquilinosApi, type Imovel } from "@/api";
import { MapaDoImovel } from "@/componentes/mapa";
import { CenaDoImovel } from "@/componentes/tres";
import { useAvisos } from "@/componentes/ui/avisos";
import { Botao, BotaoLink } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Confirmacao } from "@/componentes/ui/confirmacao";
import { Carregando, FalhaAoCarregar, Vazio } from "@/componentes/ui/estados";
import { EtiquetaStatus } from "@/componentes/ui/etiqueta-status";
import { Dados, Secao } from "@/componentes/ui/secao";
import { Tabela, Td, Th, Tr } from "@/componentes/ui/tabela";
import { ROTULO_TIPO_IMOVEL, data, moeda } from "@/lib/formatar";
import { useIdDaRota } from "@/lib/use-id-da-rota";

export function DetalheDoImovel() {
  const id = useIdDaRota();
  const imovel = useQuery({ queryKey: chaves.imoveis.detalhe(id), queryFn: () => imoveisApi.buscar(id) });

  if (imovel.isPending) return <Carregando />;
  if (imovel.isError) {
    return (
      <>
        <CabecalhoPagina titulo="Imóvel" voltar={{ href: "/imoveis", rotulo: "Imóveis" }} />
        <Secao>
          <FalhaAoCarregar erro={imovel.error} />
        </Secao>
      </>
    );
  }
  return <Conteudo imovel={imovel.data} />;
}

function Conteudo({ imovel }: { imovel: Imovel }) {
  const router = useRouter();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);

  const moradores = useQuery({
    queryKey: chaves.inquilinos.lista(imovel.id),
    queryFn: () => inquilinosApi.listar(imovel.id),
  });

  const avisarErro = (erro: unknown) =>
    avisar(erro instanceof ErroApi ? erro.message : "Não foi possível concluir. Tente de novo.", "erro");

  const alterarStatus = useMutation({
    mutationFn: (status: "EM_MANUTENCAO" | "VAGO") => imoveisApi.alterarStatus(imovel.id, status),
    onSuccess: (atualizado) => {
      clienteDeConsultas.setQueryData(chaves.imoveis.detalhe(imovel.id), atualizado);
      clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos });
      avisar(atualizado.status === "EM_MANUTENCAO" ? "Imóvel em manutenção." : "Imóvel liberado da manutenção.");
    },
    onError: avisarErro,
  });

  const remover = useMutation({
    mutationFn: () => imoveisApi.remover(imovel.id),
    onSuccess: () => {
      clienteDeConsultas.removeQueries({ queryKey: chaves.imoveis.detalhe(imovel.id) });
      clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos });
      avisar("Imóvel removido.");
      router.replace("/imoveis");
    },
    onError: (erro) => {
      setConfirmarRemocao(false);
      avisarErro(erro);
    },
  });

  const { endereco } = imovel;

  return (
    <>
      <CabecalhoPagina
        voltar={{ href: "/imoveis", rotulo: "Imóveis" }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {imovel.apelido}
            <EtiquetaStatus status={imovel.status} />
          </span>
        }
        descricao={`${ROTULO_TIPO_IMOVEL[imovel.tipo]} · ${endereco.bairro}, ${endereco.cidade}/${endereco.uf}`}
        acoes={
          <>
            {imovel.status === "VAGO" && (
              <Botao variante="secundario" onClick={() => alterarStatus.mutate("EM_MANUTENCAO")} carregando={alterarStatus.isPending}>
                <Wrench aria-hidden className="size-4" />
                Colocar em manutenção
              </Botao>
            )}
            {imovel.status === "EM_MANUTENCAO" && (
              <Botao variante="secundario" onClick={() => alterarStatus.mutate("VAGO")} carregando={alterarStatus.isPending}>
                <Wrench aria-hidden className="size-4" />
                Encerrar manutenção
              </Botao>
            )}
            <BotaoLink href={`/imoveis/${imovel.id}/editar`} variante="secundario">
              <Pencil aria-hidden className="size-4" />
              Editar
            </BotaoLink>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Secao titulo="Dados do imóvel">
          <Dados
            itens={[
              {
                rotulo: "Endereço",
                valor: `${endereco.logradouro}, ${endereco.numero}${endereco.complemento ? ` - ${endereco.complemento}` : ""}`,
              },
              { rotulo: "Bairro", valor: endereco.bairro },
              { rotulo: "Cidade", valor: `${endereco.cidade}/${endereco.uf}` },
              { rotulo: "CEP", valor: <span className="numeros">{endereco.cep}</span> },
              { rotulo: "Tipo", valor: ROTULO_TIPO_IMOVEL[imovel.tipo] },
              { rotulo: "Aluguel", valor: <span className="numeros">{moeda(imovel.valorAluguel)}</span> },
            ]}
          />
          {imovel.observacoes && (
            <div className="mt-5 border-t border-linha pt-4">
              <p className="text-[13px] font-medium text-tinta-fraca">Observações</p>
              <p className="mt-1 text-sm whitespace-pre-line">{imovel.observacoes}</p>
            </div>
          )}
        </Secao>

        <Secao
          semEspaco
          titulo="Moradores"
          acoes={
            imovel.status !== "EM_MANUTENCAO" && (
              <BotaoLink href={`/inquilinos/novo?imovelId=${imovel.id}`} variante="fantasma" tamanho="pequeno">
                <Plus aria-hidden className="size-4" />
                Inquilino
              </BotaoLink>
            )
          }
        >
          {moradores.isPending ? (
            <Carregando linhas={2} />
          ) : moradores.isError ? (
            <FalhaAoCarregar erro={moradores.error} />
          ) : moradores.data.length === 0 ? (
            <Vazio
              titulo="Ninguém mora aqui"
              descricao={
                imovel.status === "EM_MANUTENCAO"
                  ? "Encerre a manutenção para poder receber inquilinos."
                  : "Cadastre um inquilino neste imóvel e ele passa a constar como alugado."
              }
            />
          ) : (
            <Tabela>
              <thead>
                <tr>
                  <Th>Inquilino</Th>
                  <Th>Desde</Th>
                </tr>
              </thead>
              <tbody>
                {moradores.data.map((inquilino) => (
                  <Tr key={inquilino.id}>
                    <Td>
                      <Link href={`/inquilinos/${inquilino.id}`} className="font-medium hover:text-vercelli-700 hover:underline">
                        {inquilino.nome}
                      </Link>
                    </Td>
                    <Td className="numeros text-tinta-suave">{data(inquilino.dataEntrada)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </Secao>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Secao titulo="Localização" semEspaco>
          {imovel.localizacao ? (
            <div className="h-72 overflow-hidden rounded-b-lg">
              <MapaDoImovel imovel={{ ...imovel, localizacao: imovel.localizacao }} />
            </div>
          ) : (
            <Vazio
              titulo="Sem localização no mapa"
              descricao="Marque o local na edição do imóvel para vê-lo aqui e no mapa geral."
              acao={
                <BotaoLink href={`/imoveis/${imovel.id}/editar`} variante="secundario" tamanho="pequeno">
                  Marcar no mapa
                </BotaoLink>
              }
            />
          )}
        </Secao>
        <Secao titulo="Maquete" semEspaco>
          <div className="h-72 overflow-hidden rounded-b-lg">
            <CenaDoImovel imovel={imovel} />
          </div>
        </Secao>
      </div>

      <Secao titulo="Remover imóvel" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-tinta-suave">
            {imovel.status === "ALUGADO"
              ? "Um imóvel alugado não pode ser removido. Registre a saída dos inquilinos antes."
              : "Remove o imóvel do sistema. Os documentos que já estão no Google Drive continuam lá."}
          </p>
          <Botao variante="perigo" disabled={imovel.status === "ALUGADO"} onClick={() => setConfirmarRemocao(true)}>
            <Trash2 aria-hidden className="size-4" />
            Remover imóvel
          </Botao>
        </div>
      </Secao>

      <Confirmacao
        aberto={confirmarRemocao}
        titulo="Remover este imóvel?"
        rotuloConfirmar="Remover"
        perigoso
        carregando={remover.isPending}
        onConfirmar={() => remover.mutate()}
        onCancelar={() => setConfirmarRemocao(false)}
      >
        <strong className="text-tinta">{imovel.apelido}</strong> será removido. Essa ação não pode ser desfeita.
      </Confirmacao>
    </>
  );
}

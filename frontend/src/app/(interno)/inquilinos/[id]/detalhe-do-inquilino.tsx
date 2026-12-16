"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DoorOpen, Pencil, Trash2, Upload } from "lucide-react";
import { chaves, documentosApi, driveApi, ErroApi, inquilinosApi, type Inquilino } from "@/api";
import { TabelaDocumentos } from "@/componentes/documentos/tabela-documentos";
import { useAvisos } from "@/componentes/ui/avisos";
import { Botao, BotaoLink } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Confirmacao } from "@/componentes/ui/confirmacao";
import { Carregando, FalhaAoCarregar } from "@/componentes/ui/estados";
import { Dados, Secao } from "@/componentes/ui/secao";
import { data } from "@/lib/formatar";
import { useIdDaRota } from "@/lib/use-id-da-rota";

/** Os mesmos formatos que o backend aceita para contratos. */
const FORMATOS_DE_CONTRATO = ".pdf,.doc,.docx,.jpg,.jpeg,.png";
const TAMANHO_MAXIMO = 10 * 1024 * 1024;

export function DetalheDoInquilino() {
  const id = useIdDaRota();
  const inquilino = useQuery({ queryKey: chaves.inquilinos.detalhe(id), queryFn: () => inquilinosApi.buscar(id) });

  if (inquilino.isPending) return <Carregando />;
  if (inquilino.isError) {
    return (
      <>
        <CabecalhoPagina titulo="Inquilino" voltar={{ href: "/inquilinos", rotulo: "Inquilinos" }} />
        <Secao>
          <FalhaAoCarregar erro={inquilino.error} />
        </Secao>
      </>
    );
  }
  return <Conteudo inquilino={inquilino.data} />;
}

function Conteudo({ inquilino }: { inquilino: Inquilino }) {
  const router = useRouter();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const [confirmar, setConfirmar] = useState<"saida" | "remocao" | null>(null);

  const avisarErro = (erro: unknown) =>
    avisar(erro instanceof ErroApi ? erro.message : "Não foi possível concluir. Tente de novo.", "erro");

  const atualizarListas = () =>
    Promise.all([
      clienteDeConsultas.invalidateQueries({ queryKey: chaves.inquilinos.todos }),
      clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos }),
    ]);

  const registrarSaida = useMutation({
    mutationFn: () => inquilinosApi.registrarSaida(inquilino.id),
    onSuccess: async (atualizado) => {
      clienteDeConsultas.setQueryData(chaves.inquilinos.detalhe(inquilino.id), atualizado);
      await atualizarListas();
      setConfirmar(null);
      avisar("Saída registrada.");
    },
    onError: (erro) => {
      setConfirmar(null);
      avisarErro(erro);
    },
  });

  const remover = useMutation({
    mutationFn: () => inquilinosApi.remover(inquilino.id),
    onSuccess: async () => {
      clienteDeConsultas.removeQueries({ queryKey: chaves.inquilinos.detalhe(inquilino.id) });
      await atualizarListas();
      avisar("Inquilino removido.");
      router.replace("/inquilinos");
    },
    onError: (erro) => {
      setConfirmar(null);
      avisarErro(erro);
    },
  });

  return (
    <>
      <CabecalhoPagina
        voltar={{ href: "/inquilinos", rotulo: "Inquilinos" }}
        titulo={inquilino.nome}
        descricao={<span className="numeros">CPF {inquilino.cpf}</span>}
        acoes={
          <BotaoLink href={`/inquilinos/${inquilino.id}/editar`} variante="secundario">
            <Pencil aria-hidden className="size-4" />
            Editar
          </BotaoLink>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Secao titulo="Contato">
          <Dados
            itens={[
              { rotulo: "Telefone", valor: <span className="numeros">{inquilino.telefone ?? "—"}</span> },
              {
                rotulo: "E-mail",
                valor: inquilino.email ? (
                  <a href={`mailto:${inquilino.email}`} className="text-vercelli-700 hover:underline">
                    {inquilino.email}
                  </a>
                ) : (
                  "—"
                ),
              },
            ]}
          />
          {inquilino.observacoes && (
            <div className="mt-5 border-t border-linha pt-4">
              <p className="text-[13px] font-medium text-tinta-fraca">Observações</p>
              <p className="mt-1 text-sm whitespace-pre-line">{inquilino.observacoes}</p>
            </div>
          )}
        </Secao>

        <Secao titulo="Moradia">
          {inquilino.imovel ? (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <Dados
                itens={[
                  {
                    rotulo: "Imóvel",
                    valor: (
                      <Link href={`/imoveis/${inquilino.imovel.id}`} className="font-semibold text-vercelli-700 hover:underline">
                        {inquilino.imovel.apelido}
                      </Link>
                    ),
                  },
                  { rotulo: "Mora desde", valor: <span className="numeros">{data(inquilino.dataEntrada)}</span> },
                ]}
              />
              <Botao variante="secundario" tamanho="pequeno" onClick={() => setConfirmar("saida")}>
                <DoorOpen aria-hidden className="size-4" />
                Registrar saída
              </Botao>
            </div>
          ) : (
            <p className="text-sm text-tinta-suave">
              Não mora em nenhum imóvel no momento.{" "}
              <Link href={`/inquilinos/${inquilino.id}/editar`} className="font-semibold text-vercelli-700 hover:underline">
                Vincular a um imóvel
              </Link>
            </p>
          )}
        </Secao>
      </div>

      <Contratos inquilino={inquilino} />

      <Secao titulo="Remover inquilino" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-tinta-suave">
            Apaga o cadastro. Os contratos continuam no Google Drive e no histórico de documentos.
          </p>
          <Botao variante="perigo" onClick={() => setConfirmar("remocao")}>
            <Trash2 aria-hidden className="size-4" />
            Remover inquilino
          </Botao>
        </div>
      </Secao>

      <Confirmacao
        aberto={confirmar === "saida"}
        titulo="Registrar a saída?"
        rotuloConfirmar="Registrar saída"
        carregando={registrarSaida.isPending}
        onConfirmar={() => registrarSaida.mutate()}
        onCancelar={() => setConfirmar(null)}
      >
        {inquilino.nome} deixa de morar em <strong className="text-tinta">{inquilino.imovel?.apelido}</strong>, mas
        continua cadastrado. Se for o último morador, o imóvel volta a ficar vago.
      </Confirmacao>

      <Confirmacao
        aberto={confirmar === "remocao"}
        titulo="Remover este inquilino?"
        rotuloConfirmar="Remover"
        perigoso
        carregando={remover.isPending}
        onConfirmar={() => remover.mutate()}
        onCancelar={() => setConfirmar(null)}
      >
        O cadastro de <strong className="text-tinta">{inquilino.nome}</strong> será apagado. Essa ação não pode ser
        desfeita.
      </Confirmacao>
    </>
  );
}

function Contratos({ inquilino }: { inquilino: Inquilino }) {
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const seletorDeArquivo = useRef<HTMLInputElement>(null);

  const filtros = { tipo: "CONTRATO" as const, inquilinoId: inquilino.id };
  const contratos = useQuery({ queryKey: chaves.documentos.lista(filtros), queryFn: () => documentosApi.listar(filtros) });
  const drive = useQuery({ queryKey: chaves.drive, queryFn: driveApi.status });

  const enviar = useMutation({
    mutationFn: (arquivo: File) => documentosApi.enviarContrato(inquilino.id, arquivo),
    onSuccess: () => {
      clienteDeConsultas.invalidateQueries({ queryKey: chaves.documentos.todos });
      avisar("Contrato enviado ao Google Drive.");
    },
    onError: (erro) =>
      avisar(erro instanceof ErroApi ? erro.message : "Não foi possível enviar o contrato.", "erro"),
  });

  function aoEscolherArquivo(evento: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (arquivo.size > TAMANHO_MAXIMO) {
      avisar("O arquivo passa de 10 MB.", "erro");
      return;
    }
    enviar.mutate(arquivo);
  }

  const driveConectado = drive.data?.conectado;

  return (
    <Secao
      semEspaco
      titulo="Contratos"
      className="mt-6"
      acoes={
        driveConectado && (
          <>
            <input
              ref={seletorDeArquivo}
              type="file"
              accept={FORMATOS_DE_CONTRATO}
              onChange={aoEscolherArquivo}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
            />
            <Botao
              variante="fantasma"
              tamanho="pequeno"
              carregando={enviar.isPending}
              onClick={() => seletorDeArquivo.current?.click()}
            >
              <Upload aria-hidden className="size-4" />
              Enviar contrato
            </Botao>
          </>
        )
      }
    >
      {drive.data && !driveConectado && (
        <p className="border-b border-linha px-5 py-3 text-sm text-tinta-suave">
          {drive.data.disponivel ? (
            <>
              Os contratos ficam no seu Google Drive.{" "}
              <Link href="/configuracoes" className="font-semibold text-vercelli-700 hover:underline">
                Conecte o Drive
              </Link>{" "}
              para enviar.
            </>
          ) : (
            "O envio de contratos depende do Google Drive, que não está configurado no servidor."
          )}
        </p>
      )}
      {contratos.isPending ? (
        <Carregando linhas={2} />
      ) : contratos.isError ? (
        <FalhaAoCarregar erro={contratos.error} />
      ) : contratos.data.length === 0 ? (
        <p className="px-5 py-6 text-sm text-tinta-fraca">Nenhum contrato enviado. Aceita PDF, Word, JPG ou PNG, até 10 MB.</p>
      ) : (
        <TabelaDocumentos documentos={contratos.data} semTipo />
      )}
    </Secao>
  );
}

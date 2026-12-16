"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CloudUpload, DatabaseBackup, Download } from "lucide-react";
import { chaves, documentosApi, driveApi, ErroApi, type TipoDocumento } from "@/api";
import { TabelaDocumentos } from "@/componentes/documentos/tabela-documentos";
import { useAvisos } from "@/componentes/ui/avisos";
import { Botao, estiloDeBotao } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Alerta, Carregando, FalhaAoCarregar, Vazio } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { cx } from "@/lib/classes";

const FILTROS: Array<{ tipo?: TipoDocumento; rotulo: string }> = [
  { rotulo: "Todos" },
  { tipo: "CONTRATO", rotulo: "Contratos" },
  { tipo: "RELATORIO", rotulo: "Relatórios" },
  { tipo: "BACKUP", rotulo: "Backups" },
];

export function PaginaDeDocumentos() {
  const caminho = usePathname();
  const parametros = useSearchParams();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const tipo = FILTROS.find((f) => f.tipo === parametros.get("tipo"))?.tipo;

  const filtros = tipo ? { tipo } : {};
  const documentos = useQuery({ queryKey: chaves.documentos.lista(filtros), queryFn: () => documentosApi.listar(filtros) });
  const drive = useQuery({ queryKey: chaves.drive, queryFn: driveApi.status });
  const driveConectado = drive.data?.conectado ?? false;

  const aoConcluir = (mensagem: string) => () => {
    clienteDeConsultas.invalidateQueries({ queryKey: chaves.documentos.todos });
    avisar(mensagem);
  };
  const aoFalhar = (erro: unknown) =>
    avisar(erro instanceof ErroApi ? erro.message : "Não foi possível concluir. Tente de novo.", "erro");

  const relatorio = useMutation({
    mutationFn: documentosApi.salvarRelatorioNoDrive,
    onSuccess: aoConcluir("Relatório salvo no Google Drive."),
    onError: aoFalhar,
  });
  const backup = useMutation({
    mutationFn: documentosApi.gerarBackup,
    onSuccess: aoConcluir("Backup salvo no Google Drive."),
    onError: aoFalhar,
  });

  return (
    <>
      <CabecalhoPagina
        titulo="Documentos"
        descricao="Contratos, relatórios e backups guardados no seu Google Drive."
      />

      {drive.data && !driveConectado && (
        <div className="mb-6">
          <Alerta tom="atencao">
            {drive.data.disponivel ? (
              <>
                O Google Drive não está conectado. O relatório em CSV continua disponível para baixar.{" "}
                <Link href="/configuracoes" className="font-semibold underline">
                  Conectar o Drive
                </Link>
              </>
            ) : (
              "A integração com o Google Drive não está configurada no servidor."
            )}
          </Alerta>
        </div>
      )}

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Acao
          titulo="Relatório de imóveis"
          descricao="Planilha CSV com todos os imóveis, status e inquilinos. Abre no Excel."
        >
          <a href={documentosApi.urlRelatorioCsv} download className={estiloDeBotao({ variante: "secundario", tamanho: "pequeno" })}>
            <Download aria-hidden className="size-4" />
            Baixar CSV
          </a>
          <Botao
            variante="secundario"
            tamanho="pequeno"
            disabled={!driveConectado}
            carregando={relatorio.isPending}
            onClick={() => relatorio.mutate()}
          >
            <CloudUpload aria-hidden className="size-4" />
            Salvar no Drive
          </Botao>
        </Acao>
        <Acao
          titulo="Backup completo"
          descricao="Cópia de todos os seus dados em JSON, salva numa pasta do Drive."
        >
          <Botao
            variante="secundario"
            tamanho="pequeno"
            disabled={!driveConectado}
            carregando={backup.isPending}
            onClick={() => backup.mutate()}
          >
            <DatabaseBackup aria-hidden className="size-4" />
            Gerar backup
          </Botao>
        </Acao>
        <Acao titulo="Contratos" descricao="São enviados na página de cada inquilino.">
          <Link href="/inquilinos" className="text-[13px] font-semibold text-vercelli-700 hover:underline">
            Ir para inquilinos
          </Link>
        </Acao>
      </div>

      <nav aria-label="Filtrar por tipo" className="mb-4 flex gap-1 overflow-x-auto border-b border-linha [scrollbar-width:none]">
        {FILTROS.map((filtro) => {
          const ativo = filtro.tipo === tipo;
          return (
            <Link
              key={filtro.rotulo}
              href={filtro.tipo ? `${caminho}?tipo=${filtro.tipo}` : caminho}
              aria-current={ativo ? "page" : undefined}
              className={cx(
                "-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap",
                ativo ? "border-vercelli-600 text-vercelli-700" : "border-transparent text-tinta-suave hover:text-tinta",
              )}
            >
              {filtro.rotulo}
            </Link>
          );
        })}
      </nav>

      <Secao semEspaco>
        {documentos.isPending ? (
          <Carregando />
        ) : documentos.isError ? (
          <FalhaAoCarregar erro={documentos.error} tentarDeNovo={() => documentos.refetch()} />
        ) : documentos.data.length === 0 ? (
          <Vazio titulo="Nenhum documento" descricao="Os arquivos enviados ao Google Drive aparecem aqui." />
        ) : (
          <TabelaDocumentos documentos={documentos.data} semTipo={Boolean(tipo)} />
        )}
      </Secao>
    </>
  );
}

function Acao({ titulo, descricao, children }: { titulo: string; descricao: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-lg border border-linha bg-white p-5">
      <h2 className="text-[15px] font-semibold">{titulo}</h2>
      <p className="mt-1 flex-1 text-[13px] text-tinta-suave">{descricao}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

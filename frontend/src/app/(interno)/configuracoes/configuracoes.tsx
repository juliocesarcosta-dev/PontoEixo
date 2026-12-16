"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi, chaves, driveApi, ErroApi } from "@/api";
import { useAvisos } from "@/componentes/ui/avisos";
import { Botao } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Confirmacao } from "@/componentes/ui/confirmacao";
import { Alerta, Carregando, FalhaAoCarregar } from "@/componentes/ui/estados";
import { Dados, Secao } from "@/componentes/ui/secao";
import { dataHora } from "@/lib/formatar";

export function Configuracoes() {
  const usuario = useQuery({ queryKey: chaves.usuario, queryFn: authApi.usuarioAtual, staleTime: Infinity });

  return (
    <>
      <CabecalhoPagina titulo="Configurações" />
      <div className="space-y-6">
        <Secao titulo="Conta">
          {usuario.data ? (
            <Dados
              itens={[
                { rotulo: "Nome", valor: usuario.data.nome },
                { rotulo: "E-mail", valor: usuario.data.email },
              ]}
            />
          ) : (
            <Carregando linhas={1} />
          )}
        </Secao>
        <ConexaoDrive />
      </div>
    </>
  );
}

function ConexaoDrive() {
  const router = useRouter();
  const parametros = useSearchParams();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const [confirmarDesconexao, setConfirmarDesconexao] = useState(false);

  // O backend volta para cá com ?drive=conectado ou ?drive=erro depois do Google.
  const retornoDoGoogle = parametros.get("drive");
  const [resultado] = useState(retornoDoGoogle);
  useEffect(() => {
    if (!retornoDoGoogle) return;
    clienteDeConsultas.invalidateQueries({ queryKey: chaves.drive });
    router.replace("/configuracoes", { scroll: false }); // tira o parâmetro da URL
  }, [retornoDoGoogle, clienteDeConsultas, router]);

  const status = useQuery({ queryKey: chaves.drive, queryFn: driveApi.status });

  const conectar = useMutation({
    mutationFn: driveApi.iniciarConexao,
    onSuccess: ({ urlAutorizacao }) => window.location.assign(urlAutorizacao),
    onError: (erro) =>
      avisar(erro instanceof ErroApi ? erro.message : "Não foi possível iniciar a conexão.", "erro"),
  });

  const desconectar = useMutation({
    mutationFn: driveApi.desconectar,
    onSuccess: () => {
      clienteDeConsultas.invalidateQueries({ queryKey: chaves.drive });
      setConfirmarDesconexao(false);
      avisar("Google Drive desconectado.");
    },
    onError: (erro) => {
      setConfirmarDesconexao(false);
      avisar(erro instanceof ErroApi ? erro.message : "Não foi possível desconectar.", "erro");
    },
  });

  return (
    <Secao titulo="Google Drive">
      {resultado === "conectado" && (
        <div className="mb-5">
          <Alerta tom="info">Google Drive conectado. Os arquivos vão para a pasta “PontoEixo” do seu Drive.</Alerta>
        </div>
      )}
      {resultado === "erro" && (
        <div className="mb-5">
          <Alerta>Não foi possível conectar o Google Drive. Tente de novo e aceite o acesso solicitado.</Alerta>
        </div>
      )}

      {status.isPending ? (
        <Carregando linhas={2} />
      ) : status.isError ? (
        <FalhaAoCarregar erro={status.error} tentarDeNovo={() => status.refetch()} />
      ) : !status.data.disponivel ? (
        <p className="text-sm text-tinta-suave">
          A integração não está configurada no servidor. Defina <code className="text-[13px]">GOOGLE_CLIENT_ID</code> e{" "}
          <code className="text-[13px]">GOOGLE_CLIENT_SECRET</code> no backend (veja docs/backend.md).
        </p>
      ) : status.data.conectado ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Dados
            itens={[
              {
                rotulo: "Situação",
                valor: (
                  <span className="inline-flex items-center gap-2 font-semibold text-potenza-700">
                    <span aria-hidden className="size-2 rounded-full bg-potenza-600" />
                    Conectado
                  </span>
                ),
              },
              { rotulo: "Desde", valor: <span className="numeros">{dataHora(status.data.conectadoEm)}</span> },
            ]}
          />
          <Botao variante="perigo" tamanho="pequeno" onClick={() => setConfirmarDesconexao(true)}>
            Desconectar
          </Botao>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-tinta-suave">
            Conecte o seu Google Drive para guardar contratos, relatórios e backups. O PontoEixo só enxerga os arquivos
            que ele mesmo criar.
          </p>
          <Botao onClick={() => conectar.mutate()} carregando={conectar.isPending}>
            Conectar Google Drive
          </Botao>
        </div>
      )}

      <Confirmacao
        aberto={confirmarDesconexao}
        titulo="Desconectar o Google Drive?"
        rotuloConfirmar="Desconectar"
        perigoso
        carregando={desconectar.isPending}
        onConfirmar={() => desconectar.mutate()}
        onCancelar={() => setConfirmarDesconexao(false)}
      >
        Os arquivos já enviados continuam no seu Drive. Novos contratos, relatórios e backups ficam bloqueados até você
        conectar de novo.
      </Confirmacao>
    </Secao>
  );
}

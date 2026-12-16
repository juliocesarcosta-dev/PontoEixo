"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { chaves, inquilinosApi } from "@/api";
import { FormularioInquilino } from "@/componentes/inquilinos/formulario-inquilino";
import { useAvisos } from "@/componentes/ui/avisos";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";

export function NovoInquilino() {
  const router = useRouter();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const imovelId = Number(useSearchParams().get("imovelId")) || undefined;
  const voltarPara = imovelId ? `/imoveis/${imovelId}` : "/inquilinos";

  return (
    <>
      <CabecalhoPagina
        titulo="Novo inquilino"
        voltar={{ href: voltarPara, rotulo: imovelId ? "Voltar ao imóvel" : "Inquilinos" }}
      />
      <FormularioInquilino
        imovelIdInicial={imovelId}
        rotuloSalvar="Cadastrar inquilino"
        urlCancelar={voltarPara}
        onSalvar={async (dados) => {
          const inquilino = await inquilinosApi.criar(dados);
          // Com imóvel, o status dele muda para alugado: atualiza as duas listas.
          await Promise.all([
            clienteDeConsultas.invalidateQueries({ queryKey: chaves.inquilinos.todos }),
            clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos }),
          ]);
          avisar("Inquilino cadastrado.");
          router.push(`/inquilinos/${inquilino.id}`);
        }}
      />
    </>
  );
}

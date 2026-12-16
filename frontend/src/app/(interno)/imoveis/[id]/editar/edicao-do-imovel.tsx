"use client";

import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { chaves, imoveisApi } from "@/api";
import { FormularioImovel } from "@/componentes/imoveis/formulario-imovel";
import { useAvisos } from "@/componentes/ui/avisos";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Carregando, FalhaAoCarregar } from "@/componentes/ui/estados";
import { useIdDaRota } from "@/lib/use-id-da-rota";

export function EdicaoDoImovel() {
  const id = useIdDaRota();
  const router = useRouter();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const imovel = useQuery({ queryKey: chaves.imoveis.detalhe(id), queryFn: () => imoveisApi.buscar(id) });

  return (
    <>
      <CabecalhoPagina
        titulo={imovel.data ? `Editar ${imovel.data.apelido}` : "Editar imóvel"}
        voltar={{ href: `/imoveis/${id}`, rotulo: "Voltar ao imóvel" }}
      />
      {imovel.isPending ? (
        <Carregando />
      ) : imovel.isError ? (
        <FalhaAoCarregar erro={imovel.error} />
      ) : (
        <FormularioImovel
          imovel={imovel.data}
          rotuloSalvar="Salvar alterações"
          urlCancelar={`/imoveis/${id}`}
          onSalvar={async (dados) => {
            const atualizado = await imoveisApi.atualizar(id, dados);
            clienteDeConsultas.setQueryData(chaves.imoveis.detalhe(id), atualizado);
            await clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos });
            // O apelido aparece na lista de inquilinos.
            await clienteDeConsultas.invalidateQueries({ queryKey: chaves.inquilinos.todos });
            avisar("Alterações salvas.");
            router.push(`/imoveis/${id}`);
          }}
        />
      )}
    </>
  );
}

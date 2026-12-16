"use client";

import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { chaves, inquilinosApi } from "@/api";
import { FormularioInquilino } from "@/componentes/inquilinos/formulario-inquilino";
import { useAvisos } from "@/componentes/ui/avisos";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Carregando, FalhaAoCarregar } from "@/componentes/ui/estados";
import { useIdDaRota } from "@/lib/use-id-da-rota";

export function EdicaoDoInquilino() {
  const id = useIdDaRota();
  const router = useRouter();
  const avisar = useAvisos();
  const clienteDeConsultas = useQueryClient();
  const inquilino = useQuery({ queryKey: chaves.inquilinos.detalhe(id), queryFn: () => inquilinosApi.buscar(id) });

  return (
    <>
      <CabecalhoPagina
        titulo={inquilino.data ? `Editar ${inquilino.data.nome}` : "Editar inquilino"}
        voltar={{ href: `/inquilinos/${id}`, rotulo: "Voltar ao inquilino" }}
      />
      {inquilino.isPending ? (
        <Carregando />
      ) : inquilino.isError ? (
        <FalhaAoCarregar erro={inquilino.error} />
      ) : (
        <FormularioInquilino
          inquilino={inquilino.data}
          rotuloSalvar="Salvar alterações"
          urlCancelar={`/inquilinos/${id}`}
          onSalvar={async (dados) => {
            const atualizado = await inquilinosApi.atualizar(id, dados);
            clienteDeConsultas.setQueryData(chaves.inquilinos.detalhe(id), atualizado);
            // Trocar de imóvel muda o status dos dois imóveis envolvidos.
            await Promise.all([
              clienteDeConsultas.invalidateQueries({ queryKey: chaves.inquilinos.todos }),
              clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos }),
            ]);
            avisar("Alterações salvas.");
            router.push(`/inquilinos/${id}`);
          }}
        />
      )}
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { chaves, imoveisApi } from "@/api";
import { FormularioImovel } from "@/componentes/imoveis/formulario-imovel";
import { useAvisos } from "@/componentes/ui/avisos";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";

export function NovoImovel() {
  const router = useRouter();
  const clienteDeConsultas = useQueryClient();
  const avisar = useAvisos();

  return (
    <>
      <CabecalhoPagina titulo="Novo imóvel" voltar={{ href: "/imoveis", rotulo: "Imóveis" }} />
      <FormularioImovel
        rotuloSalvar="Cadastrar imóvel"
        urlCancelar="/imoveis"
        onSalvar={async (dados) => {
          const imovel = await imoveisApi.criar(dados);
          await clienteDeConsultas.invalidateQueries({ queryKey: chaves.imoveis.todos });
          avisar("Imóvel cadastrado.");
          router.push(`/imoveis/${imovel.id}`);
        }}
      />
    </>
  );
}

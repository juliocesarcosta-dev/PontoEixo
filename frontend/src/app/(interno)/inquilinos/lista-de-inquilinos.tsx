"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { chaves, inquilinosApi } from "@/api";
import { BotaoLink } from "@/componentes/ui/botao";
import { CabecalhoPagina } from "@/componentes/ui/cabecalho-pagina";
import { Carregando, FalhaAoCarregar, Vazio } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { Tabela, Td, Th, Tr } from "@/componentes/ui/tabela";
import { data } from "@/lib/formatar";

/** Remove acentos e caixa, para "joao" achar "João". */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ListaDeInquilinos() {
  const [busca, setBusca] = useState("");
  const buscaAdiada = useDeferredValue(busca);
  const inquilinos = useQuery({ queryKey: chaves.inquilinos.lista(), queryFn: () => inquilinosApi.listar() });

  const termo = normalizar(buscaAdiada.trim());
  const termoNumerico = termo.replace(/\D/g, "");
  const filtrados =
    inquilinos.data?.filter(
      (inquilino) =>
        !termo ||
        normalizar(inquilino.nome).includes(termo) ||
        (termoNumerico && inquilino.cpf.replace(/\D/g, "").includes(termoNumerico)) ||
        (inquilino.imovel && normalizar(inquilino.imovel.apelido).includes(termo)),
    ) ?? [];

  return (
    <>
      <CabecalhoPagina
        titulo="Inquilinos"
        acoes={
          <BotaoLink href="/inquilinos/novo">
            <Plus aria-hidden className="size-4" />
            Novo inquilino
          </BotaoLink>
        }
      />

      <Secao semEspaco>
        {inquilinos.isPending ? (
          <Carregando />
        ) : inquilinos.isError ? (
          <FalhaAoCarregar erro={inquilinos.error} tentarDeNovo={() => inquilinos.refetch()} />
        ) : inquilinos.data.length === 0 ? (
          <Vazio
            titulo="Nenhum inquilino cadastrado"
            descricao="Cadastre os inquilinos e indique em qual imóvel cada um mora."
            acao={<BotaoLink href="/inquilinos/novo">Cadastrar inquilino</BotaoLink>}
          />
        ) : (
          <>
            <div className="border-b border-linha p-3">
              <label className="relative block max-w-sm">
                <span className="sr-only">Buscar inquilino</span>
                <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-tinta-fraca" />
                <input
                  type="search"
                  value={busca}
                  onChange={(evento) => setBusca(evento.target.value)}
                  placeholder="Buscar por nome, CPF ou imóvel"
                  className="h-9 w-full rounded-md border border-linha-forte bg-white pr-3 pl-9 text-sm placeholder:text-tinta-fraca focus:border-vercelli-500 focus:ring-2 focus:ring-vercelli-100 focus:outline-none"
                />
              </label>
            </div>
            {filtrados.length === 0 ? (
              <Vazio titulo="Nenhum inquilino encontrado" descricao={`Nada corresponde a “${busca}”.`} />
            ) : (
              <Tabela>
                <thead>
                  <tr>
                    <Th>Nome</Th>
                    <Th className="hidden md:table-cell">CPF</Th>
                    <Th>Imóvel</Th>
                    <Th className="hidden md:table-cell">Desde</Th>
                    <Th className="hidden md:table-cell">Contato</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((inquilino) => (
                    <Tr key={inquilino.id}>
                      <Td>
                        <Link href={`/inquilinos/${inquilino.id}`} className="font-semibold hover:text-vercelli-700 hover:underline">
                          {inquilino.nome}
                        </Link>
                      </Td>
                      <Td className="numeros hidden whitespace-nowrap text-tinta-suave md:table-cell">{inquilino.cpf}</Td>
                      <Td>
                        {inquilino.imovel ? (
                          <Link href={`/imoveis/${inquilino.imovel.id}`} className="hover:text-vercelli-700 hover:underline">
                            {inquilino.imovel.apelido}
                          </Link>
                        ) : (
                          <span className="text-tinta-fraca">Sem imóvel</span>
                        )}
                      </Td>
                      <Td className="numeros hidden whitespace-nowrap text-tinta-suave md:table-cell">{data(inquilino.dataEntrada)}</Td>
                      <Td className="hidden text-[13px] text-tinta-suave md:table-cell">
                        {inquilino.telefone && <p className="numeros whitespace-nowrap">{inquilino.telefone}</p>}
                        {inquilino.email && <p className="max-w-56 truncate">{inquilino.email}</p>}
                        {!inquilino.telefone && !inquilino.email && "—"}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Tabela>
            )}
          </>
        )}
      </Secao>
    </>
  );
}

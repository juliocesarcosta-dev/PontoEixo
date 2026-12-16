"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { chaves, imoveisApi, type Inquilino, type InquilinoEntrada } from "@/api";
import { Botao, BotaoLink } from "@/componentes/ui/botao";
import { AreaDeTexto, Campo, Entrada, Selecao } from "@/componentes/ui/campo";
import { Alerta } from "@/componentes/ui/estados";
import { Secao } from "@/componentes/ui/secao";
import { ROTULO_STATUS, cpfValido, mascaraCpf, mascaraTelefone } from "@/lib/formatar";
import { aplicarErrosDoBackend, comMascara, vazioParaNulo } from "@/lib/formularios";

const esquema = z.object({
  nome: z.string().trim().min(1, "Informe o nome").max(120),
  cpf: z.string().refine(cpfValido, "CPF inválido"),
  email: z.union([z.literal(""), z.email("E-mail inválido")]),
  telefone: z.string().refine((t) => t === "" || t.replace(/\D/g, "").length >= 10, "Telefone incompleto"),
  imovelId: z.string(),
  dataEntrada: z.string(),
  observacoes: z.string().max(1000),
});

type Dados = z.infer<typeof esquema>;

type Props = {
  inquilino?: Inquilino;
  /** Imóvel já escolhido (ao cadastrar a partir da tela do imóvel). */
  imovelIdInicial?: number;
  rotuloSalvar: string;
  urlCancelar: string;
  onSalvar: (dados: InquilinoEntrada) => Promise<unknown>;
};

export function FormularioInquilino({ inquilino, imovelIdInicial, rotuloSalvar, urlCancelar, onSalvar }: Props) {
  const [erroGeral, setErroGeral] = useState<string>();
  const imoveis = useQuery({ queryKey: chaves.imoveis.lista(), queryFn: () => imoveisApi.listar() });

  const formulario = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nome: inquilino?.nome ?? "",
      cpf: inquilino?.cpf ?? "",
      email: inquilino?.email ?? "",
      telefone: inquilino?.telefone ?? "",
      imovelId: String(inquilino?.imovel?.id ?? imovelIdInicial ?? ""),
      dataEntrada: inquilino?.dataEntrada ?? "",
      observacoes: inquilino?.observacoes ?? "",
    },
  });
  const { register, formState, control } = formulario;
  const erros = formState.errors;
  const imovelEscolhido = useWatch({ control, name: "imovelId" });

  const salvar = formulario.handleSubmit(async (dados) => {
    setErroGeral(undefined);
    try {
      await onSalvar({
        nome: dados.nome.trim(),
        cpf: dados.cpf,
        email: vazioParaNulo(dados.email),
        telefone: vazioParaNulo(dados.telefone),
        imovelId: dados.imovelId ? Number(dados.imovelId) : null,
        dataEntrada: dados.imovelId ? vazioParaNulo(dados.dataEntrada) : null,
        observacoes: vazioParaNulo(dados.observacoes),
      });
    } catch (erro) {
      setErroGeral(aplicarErrosDoBackend(erro, formulario.setError));
    }
  });

  return (
    <form onSubmit={salvar} noValidate className="space-y-6">
      {erroGeral && <Alerta>{erroGeral}</Alerta>}

      <Secao titulo="Dados pessoais">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo rotulo="Nome completo" erro={erros.nome?.message} className="sm:col-span-2">
            {(a11y) => <Entrada {...a11y} autoComplete="off" {...register("nome")} />}
          </Campo>
          <Campo rotulo="CPF" erro={erros.cpf?.message}>
            {(a11y) => (
              <Entrada {...a11y} inputMode="numeric" placeholder="000.000.000-00" className="numeros"
                {...comMascara(register("cpf"), mascaraCpf)} />
            )}
          </Campo>
          <Campo rotulo="Telefone" erro={erros.telefone?.message} opcional>
            {(a11y) => (
              <Entrada {...a11y} type="tel" placeholder="(00) 00000-0000" className="numeros"
                {...comMascara(register("telefone"), mascaraTelefone)} />
            )}
          </Campo>
          <Campo rotulo="E-mail" erro={erros.email?.message} opcional className="sm:col-span-2">
            {(a11y) => <Entrada {...a11y} type="email" {...register("email")} />}
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Moradia">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            rotulo="Imóvel onde mora"
            erro={erros.imovelId?.message}
            dica={imoveis.isError ? "Não foi possível carregar os imóveis." : "Deixe em branco se ainda não mora em nenhum."}
          >
            {(a11y) =>
              // Só monta o select com as opções prontas: senão o valor inicial
              // (ex.: imóvel vindo da URL) não encontra a opção e se perde.
              imoveis.isPending ? (
                <Selecao {...a11y} disabled>
                  <option>Carregando imóveis…</option>
                </Selecao>
              ) : (
              <Selecao {...a11y} {...register("imovelId")}>
                <option value="">Nenhum</option>
                {imoveis.data?.map((imovel) => {
                  const emManutencao = imovel.status === "EM_MANUTENCAO" && imovel.id !== inquilino?.imovel?.id;
                  return (
                    <option key={imovel.id} value={imovel.id} disabled={emManutencao}>
                      {imovel.apelido} · {ROTULO_STATUS[imovel.status]}
                    </option>
                  );
                })}
              </Selecao>
              )
            }
          </Campo>
          <Campo rotulo="Data de entrada" erro={erros.dataEntrada?.message} dica="Se ficar em branco, vale a data de hoje.">
            {(a11y) => <Entrada {...a11y} type="date" disabled={!imovelEscolhido} {...register("dataEntrada")} />}
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Observações">
        <Campo rotulo="Anotações sobre o inquilino" erro={erros.observacoes?.message} opcional>
          {(a11y) => <AreaDeTexto {...a11y} {...register("observacoes")} />}
        </Campo>
      </Secao>

      <div className="flex justify-end gap-2">
        <BotaoLink href={urlCancelar} variante="secundario">
          Cancelar
        </BotaoLink>
        <Botao type="submit" carregando={formState.isSubmitting}>
          {rotuloSalvar}
        </Botao>
      </div>
    </form>
  );
}

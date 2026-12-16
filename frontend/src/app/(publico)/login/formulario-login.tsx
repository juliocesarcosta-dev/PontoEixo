"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { authApi, chaves, ErroApi } from "@/api";
import { Botao } from "@/componentes/ui/botao";
import { Campo, Entrada } from "@/componentes/ui/campo";
import { Alerta } from "@/componentes/ui/estados";

const esquema = z.object({
  email: z.email("Informe um e-mail válido"),
  senha: z.string().min(1, "Informe a senha"),
});

type Dados = z.infer<typeof esquema>;

/** Só aceita voltar para caminhos internos, para não virar um redirecionamento aberto. */
function destinoSeguro(proximo: string | null) {
  return proximo && proximo.startsWith("/") && !proximo.startsWith("//") ? proximo : "/painel";
}

export function FormularioLogin() {
  const router = useRouter();
  const parametros = useSearchParams();
  const clienteDeConsultas = useQueryClient();
  const [erroGeral, setErroGeral] = useState<string>();

  const formulario = useForm<Dados>({ resolver: zodResolver(esquema) });
  const { errors, isSubmitting } = formulario.formState;

  const entrar = formulario.handleSubmit(async (dados) => {
    setErroGeral(undefined);
    try {
      const usuario = await authApi.login(dados);
      clienteDeConsultas.setQueryData(chaves.usuario, usuario);
      router.replace(destinoSeguro(parametros.get("proximo")));
    } catch (erro) {
      setErroGeral(
        erro instanceof ErroApi ? erro.message : "Não foi possível falar com o servidor. Ele está rodando?",
      );
    }
  });

  return (
    <form onSubmit={entrar} noValidate className="flex flex-col gap-5">
      {erroGeral && <Alerta>{erroGeral}</Alerta>}

      <Campo rotulo="E-mail" erro={errors.email?.message}>
        {(a11y) => <Entrada {...a11y} type="email" autoComplete="email" autoFocus {...formulario.register("email")} />}
      </Campo>

      <Campo rotulo="Senha" erro={errors.senha?.message}>
        {(a11y) => (
          <Entrada {...a11y} type="password" autoComplete="current-password" {...formulario.register("senha")} />
        )}
      </Campo>

      <Botao type="submit" carregando={isSubmitting} className="mt-1 w-full">
        Entrar
      </Botao>

      <p className="text-center text-sm text-tinta-suave">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-vercelli-700 hover:underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}

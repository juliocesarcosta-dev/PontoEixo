"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { authApi, chaves } from "@/api";
import { Botao } from "@/componentes/ui/botao";
import { Campo, Entrada } from "@/componentes/ui/campo";
import { Alerta } from "@/componentes/ui/estados";
import { aplicarErrosDoBackend } from "@/lib/formularios";

const esquema = z
  .object({
    nome: z.string().trim().min(1, "Informe seu nome").max(120),
    email: z.email("Informe um e-mail válido"),
    // Os mesmos limites do backend (o BCrypt ignora o que passa de 72).
    senha: z.string().min(8, "Use pelo menos 8 caracteres").max(72, "Use no máximo 72 caracteres"),
    confirmacao: z.string(),
  })
  .refine((dados) => dados.senha === dados.confirmacao, {
    path: ["confirmacao"],
    message: "As senhas não conferem",
  });

type Dados = z.infer<typeof esquema>;

export function FormularioCadastro() {
  const router = useRouter();
  const clienteDeConsultas = useQueryClient();
  const [erroGeral, setErroGeral] = useState<string>();

  const formulario = useForm<Dados>({ resolver: zodResolver(esquema) });
  const { errors, isSubmitting } = formulario.formState;

  const cadastrar = formulario.handleSubmit(async ({ nome, email, senha }) => {
    setErroGeral(undefined);
    try {
      await authApi.registrar({ nome, email, senha });
      const usuario = await authApi.login({ email, senha });
      clienteDeConsultas.setQueryData(chaves.usuario, usuario);
      router.replace("/painel");
    } catch (erro) {
      setErroGeral(aplicarErrosDoBackend(erro, formulario.setError));
    }
  });

  return (
    <form onSubmit={cadastrar} noValidate className="flex flex-col gap-5">
      {erroGeral && <Alerta>{erroGeral}</Alerta>}

      <Campo rotulo="Nome" erro={errors.nome?.message}>
        {(a11y) => <Entrada {...a11y} autoComplete="name" autoFocus {...formulario.register("nome")} />}
      </Campo>

      <Campo rotulo="E-mail" erro={errors.email?.message}>
        {(a11y) => <Entrada {...a11y} type="email" autoComplete="email" {...formulario.register("email")} />}
      </Campo>

      <Campo rotulo="Senha" erro={errors.senha?.message} dica="Pelo menos 8 caracteres.">
        {(a11y) => <Entrada {...a11y} type="password" autoComplete="new-password" {...formulario.register("senha")} />}
      </Campo>

      <Campo rotulo="Confirme a senha" erro={errors.confirmacao?.message}>
        {(a11y) => (
          <Entrada {...a11y} type="password" autoComplete="new-password" {...formulario.register("confirmacao")} />
        )}
      </Campo>

      <Botao type="submit" carregando={isSubmitting} className="mt-1 w-full">
        Criar conta
      </Botao>

      <p className="text-center text-sm text-tinta-suave">
        Já tem conta?{" "}
        <Link href="/login" className="font-semibold text-vercelli-700 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}

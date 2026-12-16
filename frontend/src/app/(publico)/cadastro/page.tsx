import type { Metadata } from "next";
import { FormularioCadastro } from "./formulario-cadastro";

export const metadata: Metadata = { title: "Criar conta" };

export default function PaginaCadastro() {
  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Criar conta</h1>
      <p className="mt-1 mb-8 text-sm text-tinta-suave">Leva menos de um minuto.</p>
      <FormularioCadastro />
    </>
  );
}

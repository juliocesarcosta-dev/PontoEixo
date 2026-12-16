import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { roteador } from "@testes/next-navigation";
import { renderizar } from "@testes/renderizar";
import { servidor } from "@testes/servidor";
import { FormularioCadastro } from "./formulario-cadastro";

async function preencher(usuario: ReturnType<typeof renderizar>["usuario"], confirmacao = "senhaForte1") {
  await usuario.type(screen.getByLabelText("Nome"), "Maria");
  await usuario.type(screen.getByLabelText("E-mail"), "maria@teste.local");
  await usuario.type(screen.getByLabelText("Senha"), "senhaForte1");
  await usuario.type(screen.getByLabelText("Confirme a senha"), confirmacao);
  await usuario.click(screen.getByRole("button", { name: "Criar conta" }));
}

describe("FormularioCadastro", () => {
  it("confere se as senhas são iguais", async () => {
    const { usuario } = renderizar(<FormularioCadastro />);
    await preencher(usuario, "outraSenha1");
    expect(await screen.findByText("As senhas não conferem")).toBeInTheDocument();
  });

  it("exige pelo menos 8 caracteres na senha", async () => {
    const { usuario } = renderizar(<FormularioCadastro />);
    await usuario.type(screen.getByLabelText("Senha"), "curta");
    await usuario.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByText("Use pelo menos 8 caracteres")).toBeInTheDocument();
  });

  it("cria a conta, entra e vai para o painel", async () => {
    const chamadas: string[] = [];
    servidor.use(
      http.get("/api/auth/csrf", () => HttpResponse.json({})),
      http.post("/api/auth/registro", () => {
        chamadas.push("registro");
        return HttpResponse.json({ id: 1, nome: "Maria", email: "maria@teste.local" }, { status: 201 });
      }),
      http.post("/api/auth/login", () => {
        chamadas.push("login");
        return HttpResponse.json({ id: 1, nome: "Maria", email: "maria@teste.local" });
      }),
    );
    const { usuario } = renderizar(<FormularioCadastro />);

    await preencher(usuario);

    await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/painel"));
    expect(chamadas).toEqual(["registro", "login"]);
  });

  it("mostra embaixo do campo o erro que o backend devolveu (e-mail já usado)", async () => {
    servidor.use(
      http.get("/api/auth/csrf", () => HttpResponse.json({})),
      http.post("/api/auth/registro", () =>
        HttpResponse.json(
          { title: "Dados inválidos", status: 400, erros: { email: "Este e-mail já está cadastrado" } },
          { status: 400 },
        ),
      ),
    );
    const { usuario } = renderizar(<FormularioCadastro />);

    await preencher(usuario);

    expect(await screen.findByText("Este e-mail já está cadastrado")).toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveAttribute("aria-invalid", "true");
  });
});

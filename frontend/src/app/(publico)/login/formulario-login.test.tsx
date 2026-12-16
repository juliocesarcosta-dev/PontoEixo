import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { navegacao, roteador } from "@testes/next-navigation";
import { renderizar } from "@testes/renderizar";
import { servidor } from "@testes/servidor";
import { FormularioLogin } from "./formulario-login";

const USUARIO = { id: 1, nome: "Maria", email: "maria@teste.local" };

function backendDeLogin() {
  servidor.use(
    http.get("/api/auth/csrf", () => HttpResponse.json({ cabecalho: "X-XSRF-TOKEN", token: "t" })),
    http.post("/api/auth/login", async ({ request }) => {
      const { senha } = (await request.json()) as { senha: string };
      return senha === "senhaCerta1"
        ? HttpResponse.json(USUARIO)
        : HttpResponse.json({ title: "Não autenticado", status: 401, detail: "E-mail ou senha inválidos" }, { status: 401 });
    }),
  );
}

async function entrar(usuario: ReturnType<typeof renderizar>["usuario"], senha: string) {
  await usuario.type(screen.getByLabelText("E-mail"), "maria@teste.local");
  await usuario.type(screen.getByLabelText("Senha"), senha);
  await usuario.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("FormularioLogin", () => {
  it("valida os campos antes de chamar o backend", async () => {
    const { usuario } = renderizar(<FormularioLogin />);

    await usuario.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByText("Informe um e-mail válido")).toBeInTheDocument();
    expect(screen.getByText("Informe a senha")).toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveAttribute("aria-invalid", "true");
  });

  it("mostra a mensagem do backend quando a senha está errada", async () => {
    backendDeLogin();
    const { usuario } = renderizar(<FormularioLogin />);

    await entrar(usuario, "senhaErrada");

    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha inválidos");
    expect(roteador.replace).not.toHaveBeenCalled();
  });

  it("entra, guarda o usuário no cache e vai para o painel", async () => {
    backendDeLogin();
    const { usuario, clienteDeConsultas } = renderizar(<FormularioLogin />);

    await entrar(usuario, "senhaCerta1");

    await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/painel"));
    expect(clienteDeConsultas.getQueryData(["usuario"])).toEqual(USUARIO);
  });

  it("volta para a página que a pessoa tentou abrir", async () => {
    backendDeLogin();
    navegacao.parametros = new URLSearchParams({ proximo: "/inquilinos/7" });
    const { usuario } = renderizar(<FormularioLogin />);

    await entrar(usuario, "senhaCerta1");

    await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/inquilinos/7"));
  });

  it.each(["//site-malicioso.com", "https://site-malicioso.com"])(
    "não redireciona para fora do sistema (proximo=%s)",
    async (proximo) => {
      backendDeLogin();
      navegacao.parametros = new URLSearchParams({ proximo });
      const { usuario } = renderizar(<FormularioLogin />);

      await entrar(usuario, "senhaCerta1");

      await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/painel"));
    },
  );
});

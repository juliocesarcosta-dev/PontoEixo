import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { navegacao, roteador } from "@testes/next-navigation";
import { renderizar } from "@testes/renderizar";
import { servidor } from "@testes/servidor";
import { Estrutura } from "./estrutura";

describe("Estrutura (telas internas)", () => {
  it("mostra o usuário logado e marca a página atual no menu", async () => {
    navegacao.caminho = "/imoveis/3";
    servidor.use(http.get("/api/auth/me", () => HttpResponse.json({ id: 1, nome: "Maria", email: "maria@teste.local" })));

    renderizar(<Estrutura>conteúdo</Estrutura>);

    expect(await screen.findByText("Maria")).toBeInTheDocument();
    const principal = screen.getAllByRole("navigation", { name: "Principal" })[0];
    expect(principal.querySelector('[aria-current="page"]')).toHaveTextContent("Imóveis");
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });

  it("volta ao login guardando a página quando a sessão expirou (401)", async () => {
    window.history.replaceState(null, "", "/inquilinos/5");
    servidor.use(http.get("/api/auth/me", () => new HttpResponse(null, { status: 401 })));

    renderizar(<Estrutura>conteúdo</Estrutura>);

    await vi.waitFor(() =>
      expect(roteador.replace).toHaveBeenCalledWith(`/login?proximo=${encodeURIComponent("/inquilinos/5")}`),
    );
  });

  it("ao sair, encerra a sessão e vai para o login mesmo se o servidor não responder", async () => {
    document.cookie = "XSRF-TOKEN=abc";
    servidor.use(
      http.get("/api/auth/me", () => HttpResponse.json({ id: 1, nome: "Maria", email: "maria@teste.local" })),
      http.post("/api/auth/logout", () => HttpResponse.error()),
    );
    const { usuario, clienteDeConsultas } = renderizar(<Estrutura>conteúdo</Estrutura>);

    await screen.findByText("Maria");
    await usuario.click(screen.getAllByRole("button", { name: "Sair" })[0]);

    await vi.waitFor(() => expect(roteador.replace).toHaveBeenCalledWith("/login"));
    expect(clienteDeConsultas.getQueryData(["usuario"])).toBeUndefined();
  });
});

import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { servidor } from "@testes/servidor";
import { ErroApi, requisicao } from "./cliente";

describe("requisicao", () => {
  it("faz GET em /api e devolve o JSON", async () => {
    servidor.use(http.get("/api/imoveis/1", () => HttpResponse.json({ id: 1, apelido: "Casa" })));
    await expect(requisicao("/imoveis/1")).resolves.toEqual({ id: 1, apelido: "Casa" });
  });

  it("monta a query string ignorando parâmetros vazios", async () => {
    let urlRecebida = "";
    servidor.use(
      http.get("/api/documentos", ({ request }) => {
        urlRecebida = request.url;
        return HttpResponse.json([]);
      }),
    );

    await requisicao("/documentos", { parametros: { tipo: "CONTRATO", inquilinoId: undefined, vazio: "", nulo: null } });

    expect(new URL(urlRecebida).search).toBe("?tipo=CONTRATO");
  });

  it("não manda o cabeçalho de CSRF em GET", async () => {
    document.cookie = "XSRF-TOKEN=abc";
    let cabecalho: string | null = "não lido";
    servidor.use(
      http.get("/api/auth/me", ({ request }) => {
        cabecalho = request.headers.get("X-XSRF-TOKEN");
        return HttpResponse.json({});
      }),
    );

    await requisicao("/auth/me");

    expect(cabecalho).toBeNull();
  });

  it("em POST, manda JSON e o token do cookie XSRF-TOKEN no cabeçalho", async () => {
    document.cookie = "XSRF-TOKEN=token%2Bcom%2Bsinais";
    let recebido: { cabecalho: string | null; tipo: string | null; corpo: unknown } | undefined;
    servidor.use(
      http.post("/api/imoveis", async ({ request }) => {
        recebido = {
          cabecalho: request.headers.get("X-XSRF-TOKEN"),
          tipo: request.headers.get("Content-Type"),
          corpo: await request.json(),
        };
        return HttpResponse.json({ id: 9 }, { status: 201 });
      }),
    );

    await requisicao("/imoveis", { metodo: "POST", corpo: { apelido: "Casa" } });

    expect(recebido).toEqual({ cabecalho: "token+com+sinais", tipo: "application/json", corpo: { apelido: "Casa" } });
  });

  it("sem o cookie de CSRF, pede um ao backend antes de alterar dados", async () => {
    const ordem: string[] = [];
    servidor.use(
      http.get("/api/auth/csrf", () => {
        ordem.push("csrf");
        return new HttpResponse(null, { headers: { "Set-Cookie": "XSRF-TOKEN=novo; Path=/" } });
      }),
      http.delete("/api/imoveis/3", ({ request }) => {
        ordem.push(`delete:${request.headers.get("X-XSRF-TOKEN")}`);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    // O Set-Cookie de uma resposta não chega ao document.cookie do jsdom; simulamos o navegador.
    const original = globalThis.fetch;
    globalThis.fetch = async (...args) => {
      const resposta = await original(...args);
      if (String(args[0]).endsWith("/api/auth/csrf")) document.cookie = "XSRF-TOKEN=novo";
      return resposta;
    };
    try {
      await expect(requisicao("/imoveis/3", { metodo: "DELETE" })).resolves.toBeUndefined();
    } finally {
      globalThis.fetch = original;
    }

    expect(ordem).toEqual(["csrf", "delete:novo"]);
  });

  it("envia FormData sem definir o Content-Type (o navegador põe o boundary)", async () => {
    // O FormData do jsdom não passa pelo fetch do Node; aqui basta ver o que o cliente entrega ao fetch.
    document.cookie = "XSRF-TOKEN=abc";
    const espiao = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ id: 1 }, { status: 201 }));
    const formulario = new FormData();
    formulario.append("arquivo", new File(["%PDF"], "contrato.pdf", { type: "application/pdf" }));

    await requisicao("/inquilinos/1/contratos", { metodo: "POST", corpo: formulario });

    const [url, init] = espiao.mock.calls[0];
    expect(url).toBe("/api/inquilinos/1/contratos");
    expect(init?.body).toBe(formulario);
    const cabecalhos = new Headers(init?.headers);
    expect(cabecalhos.has("Content-Type")).toBe(false);
    expect(cabecalhos.get("X-XSRF-TOKEN")).toBe("abc");
  });

  it("transforma o Problem Details do backend em ErroApi, com os erros por campo", async () => {
    document.cookie = "XSRF-TOKEN=abc";
    servidor.use(
      http.post("/api/inquilinos", () =>
        HttpResponse.json(
          { title: "Dados inválidos", status: 400, detail: "Confira os campos", erros: { cpf: "CPF inválido" } },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    const erro = await requisicao("/inquilinos", { metodo: "POST", corpo: {} }).catch((e) => e);

    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({ status: 400, titulo: "Dados inválidos", message: "Confira os campos", erros: { cpf: "CPF inválido" } });
  });

  it("marca o 401 como não autenticado", async () => {
    servidor.use(http.get("/api/auth/me", () => new HttpResponse(null, { status: 401 })));
    const erro = (await requisicao("/auth/me").catch((e) => e)) as ErroApi;
    expect(erro.naoAutenticado).toBe(true);
  });

  it("explica o 403 sem corpo (CSRF recusado)", async () => {
    document.cookie = "XSRF-TOKEN=vencido";
    servidor.use(http.post("/api/auth/logout", () => new HttpResponse(null, { status: 403 })));
    await expect(requisicao("/auth/logout", { metodo: "POST" })).rejects.toThrow(/Recarregue a página/);
  });

  it("dá uma mensagem genérica para erro 5xx sem JSON (ex.: backend fora do ar)", async () => {
    servidor.use(http.get("/api/imoveis", () => new HttpResponse("Internal Server Error", { status: 500 })));
    await expect(requisicao("/imoveis")).rejects.toThrow(/servidor não respondeu/);
  });
});

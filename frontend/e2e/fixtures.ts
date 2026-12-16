import { randomUUID } from "node:crypto";
import { test as base, expect, type APIRequestContext, type Page } from "@playwright/test";

/**
 * Fixtures dos testes E2E.
 *
 * - Serviços externos (ViaCEP, Nominatim, mapas do OpenStreetMap) respondem com
 *   dados falsos: o teste não depende da internet nem de dados de terceiros.
 * - `api` cria dados direto no backend (mais rápido que pela tela) usando a
 *   mesma sessão do navegador.
 * - `logado` cria um usuário novo por teste: os testes podem rodar em paralelo.
 */

export const SENHA = "senhaTeste123";

const ENDERECOS_FALSOS: Record<string, { logradouro: string; bairro: string; localidade: string; uf: string }> = {
  "01310100": { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" },
  "13010100": { logradouro: "Rua Barão de Jaguara", bairro: "Centro", localidade: "Campinas", uf: "SP" },
};

/** PNG transparente de 1x1, no lugar dos pedaços do mapa. */
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

async function simularServicosExternos(page: Page) {
  await page.route("https://viacep.com.br/ws/*/json/", (rota) => {
    const cep = rota.request().url().split("/ws/")[1].split("/")[0];
    return rota.fulfill({ json: ENDERECOS_FALSOS[cep] ?? { erro: true } });
  });
  await page.route("https://nominatim.openstreetmap.org/search?*", (rota) => {
    const busca = new URL(rota.request().url()).searchParams;
    const emSaoPaulo = (busca.get("city") ?? "").includes("São Paulo");
    return rota.fulfill({ json: [emSaoPaulo ? { lat: "-23.5649", lon: "-46.6519" } : { lat: "-22.9035", lon: "-47.0626" }] });
  });
  await page.route("https://tile.openstreetmap.org/**", (rota) =>
    rota.fulfill({ body: PIXEL, contentType: "image/png" }),
  );
}

export type DadosImovel = {
  apelido: string;
  tipo?: string;
  valorAluguel?: number | null;
  cidade?: string;
  localizacao?: { latitude: number; longitude: number } | null;
};

export class ApiDeTeste {
  constructor(private readonly request: APIRequestContext) {}

  /** Como o navegador faz: o cabeçalho leva o valor do cookie XSRF-TOKEN (modo SPA do Spring). */
  private async token() {
    const lerCookie = async () =>
      (await this.request.storageState()).cookies.find((c) => c.name === "XSRF-TOKEN")?.value;
    if (!(await lerCookie())) await this.request.get("/api/auth/csrf");
    return (await lerCookie()) ?? "";
  }

  async enviar<T>(metodo: "POST" | "PUT" | "PATCH" | "DELETE", caminho: string, dados?: unknown): Promise<T> {
    const resposta = await this.request.fetch(caminho, {
      method: metodo,
      data: dados,
      headers: { "X-XSRF-TOKEN": await this.token() },
    });
    expect(resposta.ok(), `${metodo} ${caminho} → ${resposta.status()} ${await resposta.text()}`).toBeTruthy();
    return resposta.status() === 204 ? (undefined as T) : ((await resposta.json()) as T);
  }

  async registrarEEntrar(nome: string, email: string) {
    await this.enviar("POST", "/api/auth/registro", { nome, email, senha: SENHA });
    await this.enviar("POST", "/api/auth/login", { email, senha: SENHA });
  }

  criarImovel({ apelido, tipo = "CASA", valorAluguel = 1500, cidade = "Campinas", localizacao = null }: DadosImovel) {
    return this.enviar<{ id: number }>("POST", "/api/imoveis", {
      apelido,
      tipo,
      valorAluguel,
      observacoes: null,
      localizacao,
      endereco: {
        logradouro: "Rua das Flores",
        numero: "10",
        complemento: null,
        bairro: "Centro",
        cidade,
        uf: "SP",
        cep: "13010-100",
      },
    });
  }

  criarInquilino(nome: string, cpf: string, imovelId: number | null, dataEntrada: string | null = null) {
    return this.enviar<{ id: number }>("POST", "/api/inquilinos", {
      nome,
      cpf,
      email: null,
      telefone: null,
      imovelId,
      dataEntrada,
      observacoes: null,
    });
  }

  colocarEmManutencao(imovelId: number) {
    return this.enviar("PATCH", `/api/imoveis/${imovelId}/status`, { status: "EM_MANUTENCAO" });
  }
}

export function emailUnico() {
  return `e2e-${randomUUID().slice(0, 8)}@teste.local`;
}

type Fixtures = {
  api: ApiDeTeste;
  logado: { nome: string; email: string };
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, usar) => {
    await simularServicosExternos(page);
    await usar(page);
  },
  api: async ({ page }, usar) => {
    // page.request divide os cookies com o navegador: o que a API cria, a tela enxerga.
    await usar(new ApiDeTeste(page.request));
  },
  logado: async ({ api }, usar) => {
    const usuario = { nome: "Maria Proprietária", email: emailUnico() };
    await api.registrarEEntrar(usuario.nome, usuario.email);
    await usar(usuario);
  },
});

export { expect };

/** CPFs válidos (dígitos verificadores certos), um por inquilino criado nos testes. */
export const CPFS = ["529.982.247-25", "111.444.777-35", "123.456.789-09", "935.411.347-80", "390.533.447-05"];

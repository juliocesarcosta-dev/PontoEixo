/**
 * Cliente HTTP do PontoEixo: é a única porta do frontend para o backend.
 *
 * - Toda URL começa com /api, que o Next repassa ao Spring (ver next.config.ts).
 * - O cookie de sessão vai sozinho, porque frontend e API têm o mesmo endereço.
 * - Em POST/PUT/PATCH/DELETE manda o cabeçalho X-XSRF-TOKEN com o valor do
 *   cookie XSRF-TOKEN, como o Spring Security exige.
 * - Erros viram ErroApi, com os campos do Problem Details do backend.
 */

const BASE = "/api";
const COOKIE_CSRF = "XSRF-TOKEN";
const CABECALHO_CSRF = "X-XSRF-TOKEN";
const METODOS_SEGUROS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Formato dos erros do backend (RFC 9457). */
export type ProblemDetail = {
  title?: string;
  status?: number;
  detail?: string;
  erros?: Record<string, string>;
};

export class ErroApi extends Error {
  readonly status: number;
  readonly titulo: string;
  /** Erros por campo, quando o backend recusou os dados (HTTP 400). */
  readonly erros: Record<string, string>;

  constructor(status: number, problema: ProblemDetail) {
    super(problema.detail ?? problema.title ?? `Erro ${status}`);
    this.name = "ErroApi";
    this.status = status;
    this.titulo = problema.title ?? "Erro";
    this.erros = problema.erros ?? {};
  }

  get naoAutenticado() {
    return this.status === 401;
  }
}

function lerCookie(nome: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const par = document.cookie.split("; ").find((cookie) => cookie.startsWith(`${nome}=`));
  return par ? decodeURIComponent(par.slice(nome.length + 1)) : undefined;
}

/** Garante que o cookie de CSRF exista; o backend o cria em GET /api/auth/csrf. */
async function tokenCsrf(): Promise<string | undefined> {
  const atual = lerCookie(COOKIE_CSRF);
  if (atual) return atual;
  await fetch(`${BASE}/auth/csrf`, { credentials: "same-origin" });
  return lerCookie(COOKIE_CSRF);
}

type Opcoes = {
  metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Objeto (vira JSON) ou FormData (upload de arquivo). */
  corpo?: unknown;
  parametros?: Record<string, string | number | undefined | null>;
  sinal?: AbortSignal;
};

function montarUrl(caminho: string, parametros?: Opcoes["parametros"]) {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(parametros ?? {})) {
    if (valor !== undefined && valor !== null && valor !== "") busca.set(chave, String(valor));
  }
  const consulta = busca.toString();
  return `${BASE}${caminho}${consulta ? `?${consulta}` : ""}`;
}

export async function requisicao<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const metodo = opcoes.metodo ?? "GET";
  const cabecalhos = new Headers({ Accept: "application/json" });

  let corpo: BodyInit | undefined;
  if (opcoes.corpo instanceof FormData) {
    corpo = opcoes.corpo; // o navegador define o Content-Type com o boundary
  } else if (opcoes.corpo !== undefined) {
    corpo = JSON.stringify(opcoes.corpo);
    cabecalhos.set("Content-Type", "application/json");
  }

  if (!METODOS_SEGUROS.has(metodo)) {
    const token = await tokenCsrf();
    if (token) cabecalhos.set(CABECALHO_CSRF, token);
  }

  const resposta = await fetch(montarUrl(caminho, opcoes.parametros), {
    method: metodo,
    headers: cabecalhos,
    body: corpo,
    credentials: "same-origin",
    signal: opcoes.sinal,
  });

  if (!resposta.ok) {
    throw new ErroApi(resposta.status, await lerProblema(resposta));
  }
  if (resposta.status === 204 || resposta.headers.get("Content-Length") === "0") {
    return undefined as T;
  }
  return (await resposta.json()) as T;
}

async function lerProblema(resposta: Response): Promise<ProblemDetail> {
  const tipo = resposta.headers.get("Content-Type") ?? "";
  if (tipo.includes("json")) {
    try {
      return (await resposta.json()) as ProblemDetail;
    } catch {
      // corpo vazio ou inválido: cai no padrão abaixo
    }
  }
  return {
    status: resposta.status,
    title: resposta.status === 403 ? "Acesso negado" : "Erro",
    detail:
      resposta.status === 403
        ? "A requisição foi recusada. Recarregue a página e tente de novo."
        : resposta.status >= 500
          ? "O servidor não respondeu como esperado. Tente de novo em instantes."
          : undefined,
  };
}

/** URL de um recurso para usar direto no navegador (ex.: link de download). */
export function urlDaApi(caminho: string) {
  return `${BASE}${caminho}`;
}

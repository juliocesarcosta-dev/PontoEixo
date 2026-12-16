import { NextResponse, type NextRequest } from "next/server";

const COOKIE_DE_SESSAO = "PONTOEIXO_SESSAO";
const ROTAS_PUBLICAS = ["/login", "/cadastro"];

/**
 * Checagem rápida, antes de renderizar: sem o cookie de sessão nem adianta
 * abrir as telas internas. É só uma otimização. Quem decide se a sessão vale
 * é o backend, e o layout interno volta ao login se ele responder 401.
 */
export function proxy(requisicao: NextRequest) {
  const { pathname, search } = requisicao.nextUrl;
  const temSessao = requisicao.cookies.has(COOKIE_DE_SESSAO);
  const rotaPublica = ROTAS_PUBLICAS.some((rota) => pathname.startsWith(rota));

  if (!temSessao && !rotaPublica) {
    const login = new URL("/login", requisicao.url);
    if (pathname !== "/") login.searchParams.set("proximo", pathname + search);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  // Não passa por aqui: chamadas à API, arquivos do Next e arquivos estáticos.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};

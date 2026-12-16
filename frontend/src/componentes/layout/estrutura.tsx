"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Building2, FileText, LayoutDashboard, LogOut, Menu, Settings, Users, X } from "lucide-react";
import { authApi, chaves, ErroApi } from "@/api";
import { Marca } from "@/componentes/marca";
import { cx } from "@/lib/classes";

const NAVEGACAO = [
  { href: "/painel", rotulo: "Painel", icone: LayoutDashboard },
  { href: "/indicadores", rotulo: "Indicadores", icone: BarChart3 },
  { href: "/imoveis", rotulo: "Imóveis", icone: Building2 },
  { href: "/inquilinos", rotulo: "Inquilinos", icone: Users },
  { href: "/documentos", rotulo: "Documentos", icone: FileText },
  { href: "/configuracoes", rotulo: "Configurações", icone: Settings },
];

/**
 * Esqueleto das telas internas: barra lateral, usuário logado e conteúdo.
 * Também é a proteção real das rotas: se o backend disser que a sessão não
 * vale (401), volta para o login.
 */
export function Estrutura({ children }: { children: ReactNode }) {
  const router = useRouter();
  const clienteDeConsultas = useQueryClient();
  const [menuAberto, setMenuAberto] = useState(false);

  const usuario = useQuery({ queryKey: chaves.usuario, queryFn: authApi.usuarioAtual, staleTime: Infinity });

  const sessaoExpirada = usuario.error instanceof ErroApi && usuario.error.naoAutenticado;
  useEffect(() => {
    if (sessaoExpirada) router.replace(`/login?proximo=${encodeURIComponent(window.location.pathname)}`);
  }, [sessaoExpirada, router]);

  async function sair() {
    try {
      await authApi.logout();
    } catch {
      // Mesmo se o servidor não responder, a pessoa sai da tela; a sessão expira sozinha.
    } finally {
      clienteDeConsultas.clear();
      router.replace("/login");
    }
  }

  const barraLateral = (
    <div className="flex h-full flex-col bg-potenza-600 text-white">
      <div className="flex h-16 items-center px-5">
        <Link href="/painel">
          <Marca clara />
        </Link>
      </div>
      <nav aria-label="Principal" className="flex-1 px-3 py-4">
        {/* O item ativo depende da URL, que só existe na requisição: fica num Suspense próprio. */}
        <Suspense fallback={<ItensDeNavegacao />}>
          <ItensDeNavegacaoAtivos aoNavegar={() => setMenuAberto(false)} />
        </Suspense>
      </nav>
      <div className="border-t border-white/10 p-4">
        {usuario.data && (
          <div className="mb-3 min-w-0 px-1">
            <p className="truncate text-sm font-semibold">{usuario.data.nome}</p>
            <p className="truncate text-xs text-potenza-200">{usuario.data.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={sair}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-potenza-100 hover:bg-white/10 hover:text-white"
        >
          <LogOut aria-hidden className="size-[18px]" />
          Sair
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen lg:block">{barraLateral}</aside>

      {/* Celular: barra no topo e menu sobreposto */}
      <div className="flex h-14 items-center justify-between bg-potenza-600 px-4 lg:hidden">
        <Marca clara />
        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          aria-label="Abrir menu"
          className="rounded-md p-2 text-white hover:bg-white/10"
        >
          <Menu aria-hidden className="size-5" />
        </button>
      </div>
      {menuAberto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMenuAberto(false)}
            className="absolute inset-0 bg-tinta/40"
          />
          <div className="relative h-full w-64">
            {barraLateral}
            <button
              type="button"
              onClick={() => setMenuAberto(false)}
              aria-label="Fechar menu"
              className="absolute top-4 right-3 rounded-md p-1.5 text-white hover:bg-white/10"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-10">{children}</main>
    </div>
  );
}

function ItensDeNavegacaoAtivos({ aoNavegar }: { aoNavegar: () => void }) {
  return <ItensDeNavegacao caminho={usePathname()} aoNavegar={aoNavegar} />;
}

function ItensDeNavegacao({ caminho, aoNavegar }: { caminho?: string; aoNavegar?: () => void }) {
  return (
    <ul className="space-y-1">
      {NAVEGACAO.map(({ href, rotulo, icone: Icone }) => {
        const ativo = caminho !== undefined && (caminho === href || caminho.startsWith(`${href}/`));
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={aoNavegar}
              aria-current={ativo ? "page" : undefined}
              className={cx(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                ativo ? "bg-white/15 text-white" : "text-potenza-100 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icone aria-hidden className="size-[18px]" />
              {rotulo}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

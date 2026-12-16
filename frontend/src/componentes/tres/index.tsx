"use client";

import dynamic from "next/dynamic";

/** WebGL só existe no navegador: as cenas 3D não são renderizadas no servidor. */
function Carregando3D() {
  return <div className="size-full animate-pulse bg-vercelli-50" aria-label="Carregando vista 3D" role="status" />;
}

export const CenaDeImoveis = dynamic(() => import("./cena-imoveis").then((m) => m.CenaDeImoveis), {
  ssr: false,
  loading: Carregando3D,
});

export const CenaDoImovel = dynamic(() => import("./cena-imoveis").then((m) => m.CenaDoImovel), {
  ssr: false,
  loading: Carregando3D,
});

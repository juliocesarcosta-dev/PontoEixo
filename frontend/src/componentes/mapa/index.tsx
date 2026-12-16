"use client";

import dynamic from "next/dynamic";

/** O Leaflet usa `window`: os mapas só carregam no navegador. */
function CarregandoMapa() {
  return <div className="size-full animate-pulse bg-linha/50" aria-label="Carregando mapa" role="status" />;
}

export const MapaDeImoveis = dynamic(() => import("./mapa-leaflet").then((m) => m.MapaDeImoveisLeaflet), {
  ssr: false,
  loading: CarregandoMapa,
});

export const MapaDoImovel = dynamic(() => import("./mapa-leaflet").then((m) => m.MapaDoImovelLeaflet), {
  ssr: false,
  loading: CarregandoMapa,
});

export const SeletorDeLocalizacao = dynamic(
  () => import("./mapa-leaflet").then((m) => m.SeletorDeLocalizacaoLeaflet),
  { ssr: false, loading: CarregandoMapa },
);

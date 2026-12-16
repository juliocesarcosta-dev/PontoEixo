"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { Imovel, Localizacao } from "@/api";
import { COR_STATUS } from "@/lib/cores-status";
import { ROTULO_STATUS, ROTULO_TIPO_IMOVEL, moeda } from "@/lib/formatar";

/**
 * Mapa base do OpenStreetMap (livre, sem chave). Ele é dessaturado no CSS
 * (.leaflet-tile-pane em globals.css) para os marcadores coloridos se destacarem.
 */
const CAMADA = {
  url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  atribuicao: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};

const CENTRO_DO_BRASIL: L.LatLngTuple = [-14.235, -51.925];

/** Marcador no formato da casa da marca, na cor do status. */
function icone(cor: string, destaque = false) {
  const tamanho = destaque ? 40 : 32;
  return L.divIcon({
    className: "marcador-imovel",
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho],
    popupAnchor: [0, -tamanho + 4],
    html: `<svg viewBox="0 0 48 48" width="${tamanho}" height="${tamanho}">
      <path d="M24 4.5 L44 20.2 V40.5 a3.5 3.5 0 0 1-3.5 3.5 H7.5 a3.5 3.5 0 0 1-3.5-3.5 V20.2 Z"
        fill="${cor}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="24" cy="27" r="6" fill="#fff"/>
    </svg>`,
  });
}

function camadaBase() {
  return <TileLayer url={CAMADA.url} attribution={CAMADA.atribuicao} maxZoom={19} />;
}

/* ---------------- Mapa com todos os imóveis ---------------- */

type ImovelNoMapa = Imovel & { localizacao: Localizacao };

function EnquadrarImoveis({ imoveis }: { imoveis: ImovelNoMapa[] }) {
  const mapa = useMap();
  useEffect(() => {
    if (imoveis.length === 0) return;
    const limites = L.latLngBounds(imoveis.map((i) => [i.localizacao.latitude, i.localizacao.longitude]));
    mapa.fitBounds(limites, { padding: [48, 48], maxZoom: 15 });
  }, [imoveis, mapa]);
  return null;
}

export function MapaDeImoveisLeaflet({ imoveis }: { imoveis: Imovel[] }) {
  const localizados = useMemo(
    () => imoveis.filter((imovel): imovel is ImovelNoMapa => imovel.localizacao !== null),
    [imoveis],
  );

  return (
    <MapContainer center={CENTRO_DO_BRASIL} zoom={4} scrollWheelZoom className="size-full">
      {camadaBase()}
      <EnquadrarImoveis imoveis={localizados} />
      {localizados.map((imovel) => (
        <Marker
          key={imovel.id}
          position={[imovel.localizacao.latitude, imovel.localizacao.longitude]}
          icon={icone(COR_STATUS[imovel.status])}
          title={imovel.apelido}
        >
          <Popup>
            <div className="min-w-48 font-sans">
              <p className="text-[13px] text-tinta-fraca">{ROTULO_TIPO_IMOVEL[imovel.tipo]}</p>
              <p className="text-sm font-semibold text-tinta">{imovel.apelido}</p>
              <p className="mt-1 text-[13px] text-tinta-suave">
                {imovel.endereco.logradouro}, {imovel.endereco.numero} · {imovel.endereco.bairro}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3 text-[13px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-tinta">
                  <span className="size-2 rounded-full" style={{ background: COR_STATUS[imovel.status] }} />
                  {ROTULO_STATUS[imovel.status]}
                </span>
                <span className="numeros text-tinta">{moeda(imovel.valorAluguel)}</span>
              </div>
              <Link href={`/imoveis/${imovel.id}`} className="mt-2 inline-block text-[13px] font-semibold !text-vercelli-700 hover:underline">
                Abrir imóvel
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

/* ---------------- Mapa de um imóvel só (detalhe) ---------------- */

export function MapaDoImovelLeaflet({ imovel }: { imovel: Imovel & { localizacao: Localizacao } }) {
  const posicao: L.LatLngTuple = [imovel.localizacao.latitude, imovel.localizacao.longitude];
  return (
    <MapContainer center={posicao} zoom={16} scrollWheelZoom={false} className="size-full">
      {camadaBase()}
      <Marker position={posicao} icon={icone(COR_STATUS[imovel.status], true)} title={imovel.apelido} />
    </MapContainer>
  );
}

/* ---------------- Seletor de posição (formulário) ---------------- */

function CliqueNoMapa({ aoEscolher }: { aoEscolher: (l: Localizacao) => void }) {
  useMapEvents({ click: (e) => aoEscolher({ latitude: e.latlng.lat, longitude: e.latlng.lng }) });
  return null;
}

function Recentrar({ valor }: { valor: Localizacao | null }) {
  const mapa = useMap();
  useEffect(() => {
    if (valor) mapa.setView([valor.latitude, valor.longitude], Math.max(mapa.getZoom(), 16));
  }, [valor, mapa]);
  return null;
}

type SeletorProps = { valor: Localizacao | null; aoMudar: (localizacao: Localizacao | null) => void };

export function SeletorDeLocalizacaoLeaflet({ valor, aoMudar }: SeletorProps) {
  const inicial: L.LatLngTuple = valor ? [valor.latitude, valor.longitude] : CENTRO_DO_BRASIL;
  return (
    <MapContainer center={inicial} zoom={valor ? 16 : 4} scrollWheelZoom className="size-full">
      {camadaBase()}
      <CliqueNoMapa aoEscolher={aoMudar} />
      <Recentrar valor={valor} />
      {valor && (
        <Marker
          position={[valor.latitude, valor.longitude]}
          icon={icone(COR_STATUS.ALUGADO, true)}
          draggable
          eventHandlers={{
            dragend: (evento) => {
              const { lat, lng } = (evento.target as L.Marker).getLatLng();
              aoMudar({ latitude: lat, longitude: lng });
            },
          }}
        />
      )}
    </MapContainer>
  );
}

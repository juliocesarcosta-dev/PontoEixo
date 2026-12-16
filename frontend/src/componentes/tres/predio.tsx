"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { TipoImovel } from "@/api";

/**
 * Maquete de um imóvel, em escala de um lote de 3 x 3 unidades. O formato vem
 * do tipo e a cor vem do status: o telhado/detalhes na cor cheia e as paredes
 * numa versão clara dela, para o status ser lido de longe e de cima.
 */

type Cores = { parede: string; destaque: string; vidro: string };

export function coresDoStatus(cor: string): Cores {
  const base = new THREE.Color(cor);
  return {
    parede: "#" + base.clone().lerp(new THREE.Color("#ffffff"), 0.78).getHexString(),
    destaque: cor,
    vidro: "#" + base.clone().lerp(new THREE.Color("#1b2530"), 0.35).getHexString(),
  };
}

function Caixa({
  tamanho,
  posicao,
  cor,
  rotacao,
}: {
  tamanho: [number, number, number];
  posicao: [number, number, number];
  cor: string;
  rotacao?: [number, number, number];
}) {
  return (
    <mesh position={posicao} rotation={rotacao} castShadow receiveShadow>
      <boxGeometry args={tamanho} />
      <meshStandardMaterial color={cor} roughness={0.85} />
    </mesh>
  );
}

/** Telhado de duas águas: um triângulo extrudado. */
function TelhadoDuasAguas({ largura, altura, profundidade, y, cor }: { largura: number; altura: number; profundidade: number; y: number; cor: string }) {
  const geometria = useMemo(() => {
    const forma = new THREE.Shape();
    forma.moveTo(-largura / 2, 0);
    forma.lineTo(largura / 2, 0);
    forma.lineTo(0, altura);
    forma.closePath();
    const g = new THREE.ExtrudeGeometry(forma, { depth: profundidade, bevelEnabled: false });
    g.translate(0, 0, -profundidade / 2);
    return g;
  }, [largura, altura, profundidade]);
  return (
    <mesh geometry={geometria} position={[0, y, 0]} castShadow>
      <meshStandardMaterial color={cor} roughness={0.7} />
    </mesh>
  );
}

/** Andares marcados por lajes finas, como numa maquete de arquitetura. */
function Andares({ largura, profundidade, altura, andares, cor }: { largura: number; profundidade: number; altura: number; andares: number; cor: string }) {
  return (
    <>
      {Array.from({ length: andares }, (_, i) => (
        <Caixa
          key={i}
          tamanho={[largura + 0.08, 0.06, profundidade + 0.08]}
          posicao={[0, ((i + 1) * altura) / andares, 0]}
          cor={cor}
        />
      ))}
    </>
  );
}

/** Faixas de janela nas quatro faces. */
function Janelas({ largura, profundidade, altura, andares, cor }: { largura: number; profundidade: number; altura: number; andares: number; cor: string }) {
  const faixas = [];
  for (let i = 0; i < andares; i++) {
    const y = ((i + 0.5) * altura) / andares;
    const h = (altura / andares) * 0.42;
    faixas.push(
      <Caixa key={`f${i}`} tamanho={[largura * 0.82, h, 0.02]} posicao={[0, y, profundidade / 2 + 0.01]} cor={cor} />,
      <Caixa key={`t${i}`} tamanho={[largura * 0.82, h, 0.02]} posicao={[0, y, -profundidade / 2 - 0.01]} cor={cor} />,
      <Caixa key={`l${i}`} tamanho={[0.02, h, profundidade * 0.82]} posicao={[largura / 2 + 0.01, y, 0]} cor={cor} />,
      <Caixa key={`r${i}`} tamanho={[0.02, h, profundidade * 0.82]} posicao={[-largura / 2 - 0.01, y, 0]} cor={cor} />,
    );
  }
  return <>{faixas}</>;
}

export function Predio({ tipo, cor }: { tipo: TipoImovel; cor: string }) {
  const { parede, destaque, vidro } = coresDoStatus(cor);

  switch (tipo) {
    case "CASA":
      return (
        <group>
          <Caixa tamanho={[1.8, 1.1, 1.6]} posicao={[0, 0.55, 0]} cor={parede} />
          <TelhadoDuasAguas largura={2.1} altura={0.75} profundidade={1.8} y={1.1} cor={destaque} />
          <Caixa tamanho={[0.36, 0.62, 0.04]} posicao={[0, 0.31, 0.81]} cor={destaque} />
          <Caixa tamanho={[0.4, 0.32, 0.03]} posicao={[-0.55, 0.62, 0.81]} cor={vidro} />
          <Caixa tamanho={[0.4, 0.32, 0.03]} posicao={[0.55, 0.62, 0.81]} cor={vidro} />
        </group>
      );
    case "APARTAMENTO":
      return (
        <group>
          <Caixa tamanho={[1.6, 3.3, 1.6]} posicao={[0, 1.65, 0]} cor={parede} />
          <Janelas largura={1.6} profundidade={1.6} altura={3.3} andares={6} cor={vidro} />
          <Andares largura={1.6} profundidade={1.6} altura={3.3} andares={6} cor={destaque} />
        </group>
      );
    case "SALA_COMERCIAL":
      return (
        <group>
          <Caixa tamanho={[1.7, 2.4, 1.7]} posicao={[0, 1.2, 0]} cor={vidro} />
          <Andares largura={1.7} profundidade={1.7} altura={2.4} andares={4} cor={parede} />
          <Caixa tamanho={[0.5, 0.3, 0.5]} posicao={[0.35, 2.6, -0.3]} cor={destaque} />
        </group>
      );
    case "KITNET":
      return (
        <group>
          <Caixa tamanho={[1.3, 0.95, 1.3]} posicao={[0, 0.475, 0]} cor={parede} />
          <Caixa tamanho={[1.4, 0.1, 1.4]} posicao={[0, 1.0, 0]} cor={destaque} />
          <Caixa tamanho={[0.3, 0.55, 0.04]} posicao={[-0.3, 0.275, 0.66]} cor={destaque} />
          <Caixa tamanho={[0.34, 0.28, 0.03]} posicao={[0.25, 0.55, 0.66]} cor={vidro} />
        </group>
      );
    case "LOJA":
      return (
        <group>
          <Caixa tamanho={[2.2, 1.0, 1.6]} posicao={[0, 0.5, 0]} cor={parede} />
          <Caixa tamanho={[1.8, 0.55, 0.03]} posicao={[0, 0.4, 0.81]} cor={vidro} />
          <Caixa tamanho={[2.2, 0.05, 0.55]} posicao={[0, 0.82, 1.0]} rotacao={[0.35, 0, 0]} cor={destaque} />
          <Caixa tamanho={[2.2, 0.22, 0.05]} posicao={[0, 1.1, 0.8]} cor={destaque} />
        </group>
      );
    case "GALPAO":
      return (
        <group>
          <Caixa tamanho={[2.4, 1.0, 1.9]} posicao={[0, 0.5, 0]} cor={parede} />
          <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.95, 0.95, 2.4, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={destaque} roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          <Caixa tamanho={[0.8, 0.75, 0.04]} posicao={[0, 0.375, 0.96]} cor={vidro} />
        </group>
      );
    case "TERRENO":
      return (
        <group>
          <Caixa tamanho={[2.4, 0.04, 2.4]} posicao={[0, 0.02, 0]} cor={parede} />
          {[
            [-1.15, -1.15],
            [1.15, -1.15],
            [-1.15, 1.15],
            [1.15, 1.15],
          ].map(([x, z]) => (
            <Caixa key={`${x}${z}`} tamanho={[0.08, 0.4, 0.08]} posicao={[x, 0.2, z]} cor={destaque} />
          ))}
          <Caixa tamanho={[0.05, 0.7, 0.05]} posicao={[0.6, 0.35, 0.6]} cor={destaque} />
          <Caixa tamanho={[0.6, 0.35, 0.04]} posicao={[0.6, 0.72, 0.6]} cor={destaque} />
        </group>
      );
    default:
      return (
        <group>
          <Caixa tamanho={[1.5, 1.3, 1.5]} posicao={[0, 0.65, 0]} cor={parede} />
          <Caixa tamanho={[1.6, 0.1, 1.6]} posicao={[0, 1.35, 0]} cor={destaque} />
        </group>
      );
  }
}

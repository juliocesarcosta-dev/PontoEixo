"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls, RoundedBox } from "@react-three/drei";
import { Vector3, type Group } from "three";
import type { Imovel } from "@/api";
import { COR_STATUS } from "@/lib/cores-status";
import { ROTULO_STATUS, ROTULO_TIPO_IMOVEL, moeda } from "@/lib/formatar";
import { Predio } from "./predio";

const LOTE = 3;
const RUA = 1.4;
const PASSO = LOTE + RUA;

/** Lote com a maquete: sobe um pouco ao passar o mouse e abre o imóvel no clique. */
function Lote({
  imovel,
  posicao,
  emFoco,
  aoFocar,
}: {
  imovel: Imovel;
  posicao: [number, number, number];
  emFoco: boolean;
  aoFocar: (foco: boolean) => void;
}) {
  const router = useRouter();
  const grupo = useRef<Group>(null);
  const cor = COR_STATUS[imovel.status];

  useFrame((_, delta) => {
    if (!grupo.current) return;
    const alvo = emFoco ? 0.25 : 0;
    grupo.current.position.y += (alvo - grupo.current.position.y) * Math.min(1, delta * 10);
  });

  return (
    <group position={posicao}>
      <group
        ref={grupo}
        onPointerOver={(e) => {
          e.stopPropagation();
          aoFocar(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          aoFocar(false);
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          router.push(`/imoveis/${imovel.id}`);
        }}
      >
        <RoundedBox args={[LOTE, 0.16, LOTE]} radius={0.06} position={[0, 0.08, 0]} receiveShadow>
          <meshStandardMaterial color={emFoco ? "#ffffff" : "#f7f9fb"} roughness={0.9} />
        </RoundedBox>
        {/* Faixa na cor do status na borda da frente do lote */}
        <mesh position={[0, 0.165, LOTE / 2 - 0.12]}>
          <boxGeometry args={[LOTE - 0.4, 0.01, 0.08]} />
          <meshStandardMaterial color={cor} />
        </mesh>
        <group position={[0, 0.16, 0]}>
          <Predio tipo={imovel.tipo} cor={cor} />
        </group>
      </group>
    </group>
  );
}

/**
 * Leva cada rótulo HTML para a posição do seu lote na tela, a cada quadro.
 * Os rótulos ficam fora do canvas (DOM comum), com a fonte e as cores do site.
 */
function ProjetarRotulos({
  posicoes,
  rotulos,
}: {
  posicoes: Array<[number, number, number]>;
  rotulos: React.RefObject<Array<HTMLDivElement | null>>;
}) {
  const ponto = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    posicoes.forEach(([x, y, z], i) => {
      const elemento = rotulos.current[i];
      if (!elemento) return;
      ponto.set(x, y + 0.2, z + LOTE / 2 + 0.25).project(camera);
      const visivel = ponto.z < 1;
      elemento.style.transform = `translate(-50%, -50%) translate(${((ponto.x + 1) / 2) * size.width}px, ${((1 - ponto.y) / 2) * size.height}px)`;
      elemento.style.visibility = visivel ? "visible" : "hidden";
    });
  });
  return null;
}

function Iluminacao() {
  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#ffffff", "#c6d0d8", 0.6]} />
      <directionalLight
        position={[12, 20, 10]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0005}
      />
    </>
  );
}

/** Todos os imóveis lado a lado, como um bairro em maquete. */
export function CenaDeImoveis({ imoveis }: { imoveis: Imovel[] }) {
  const colunas = Math.max(1, Math.ceil(Math.sqrt(imoveis.length)));
  const linhas = Math.max(1, Math.ceil(imoveis.length / colunas));
  const largura = colunas * PASSO + RUA;
  const profundidade = linhas * PASSO + RUA;
  const distancia = Math.max(largura, profundidade) * 0.9 + 4;

  const posicoes = useMemo(
    () =>
      imoveis.map((_, i): [number, number, number] => [
        (i % colunas) * PASSO - ((colunas - 1) * PASSO) / 2,
        0,
        Math.floor(i / colunas) * PASSO - ((linhas - 1) * PASSO) / 2,
      ]),
    [imoveis, colunas, linhas],
  );

  const [emFoco, setEmFoco] = useState<number | null>(null);
  const rotulos = useRef<Array<HTMLDivElement | null>>([]);
  const mostrarTodos = imoveis.length <= 16;

  return (
    <div className="relative size-full">
      <Canvas
        flat
        shadows
        dpr={[1, 2]}
        camera={{ position: [distancia * 0.75, distancia * 0.7, distancia * 0.9], fov: 35 }}
      >
        <color attach="background" args={["#eef3f8"]} />
        <Iluminacao />

        {/* Quadra: base com as ruas entre os lotes */}
        <RoundedBox args={[largura, 0.3, profundidade]} radius={0.12} position={[0, -0.15, 0]} receiveShadow>
          <meshStandardMaterial color="#d9e4ef" roughness={1} />
        </RoundedBox>

        {imoveis.map((imovel, i) => (
          <Lote
            key={imovel.id}
            imovel={imovel}
            posicao={posicoes[i]}
            emFoco={emFoco === i}
            aoFocar={(foco) => setEmFoco((atual) => (foco ? i : atual === i ? null : atual))}
          />
        ))}
        <ProjetarRotulos posicoes={posicoes} rotulos={rotulos} />

        <ContactShadows
          position={[0, -0.31, 0]}
          scale={Math.max(largura, profundidade) * 1.6}
          blur={2.6}
          opacity={0.35}
          far={4}
        />
        <OrbitControls
          makeDefault
          enableDamping
          minDistance={6}
          maxDistance={distancia * 2}
          maxPolarAngle={Math.PI / 2.25}
          target={[0, 0.5, 0]}
        />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {imoveis.map((imovel, i) => {
          const foco = emFoco === i;
          const cor = COR_STATUS[imovel.status];
          return (
            <div
              key={imovel.id}
              ref={(elemento) => {
                rotulos.current[i] = elemento;
              }}
              className="absolute top-0 left-0 will-change-transform"
              style={{ visibility: "hidden", zIndex: foco ? 2 : 1, display: mostrarTodos || foco ? undefined : "none" }}
            >
              <div
                className={
                  "rounded-md border bg-white/95 px-2.5 py-1.5 whitespace-nowrap shadow-sm transition-transform " +
                  (foco ? "scale-105 border-vercelli-300" : "border-linha")
                }
              >
                <p className="text-xs font-semibold text-tinta">{imovel.apelido}</p>
                {foco && (
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-tinta-suave">
                    <span className="inline-flex items-center gap-1 font-semibold text-tinta">
                      <span className="size-1.5 rounded-full" style={{ background: cor }} />
                      {ROTULO_STATUS[imovel.status]}
                    </span>
                    {ROTULO_TIPO_IMOVEL[imovel.tipo]} · <span className="numeros">{moeda(imovel.valorAluguel)}</span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Um imóvel só, girando devagar (tela de detalhe). */
export function CenaDoImovel({ imovel }: { imovel: Imovel }) {
  return (
    <Canvas flat shadows dpr={[1, 2]} camera={{ position: [4.4, 3.6, 5.2], fov: 35 }}>
      <color attach="background" args={["#eef3f8"]} />
      <Iluminacao />
      <RoundedBox args={[LOTE, 0.16, LOTE]} radius={0.06} position={[0, 0.08, 0]} receiveShadow>
        <meshStandardMaterial color="#f7f9fb" roughness={0.9} />
      </RoundedBox>
      <group position={[0, 0.16, 0]}>
        <Predio tipo={imovel.tipo} cor={COR_STATUS[imovel.status]} />
      </group>
      <ContactShadows position={[0, 0, 0]} scale={8} blur={2.4} opacity={0.35} far={3} />
      <OrbitControls
        makeDefault
        autoRotate
        autoRotateSpeed={0.8}
        enablePan={false}
        enableZoom={false}
        maxPolarAngle={Math.PI / 2.2}
        target={[0, 1, 0]}
      />
    </Canvas>
  );
}

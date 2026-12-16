import { describe, expect, it } from "vitest";
import type { Imovel, Inquilino, StatusImovel, TipoImovel } from "@/api";
import { calcularIndicadores } from "./indicadores";

let proximoId = 1;

function imovel(status: StatusImovel, valorAluguel: number | null, tipo: TipoImovel = "CASA", cidade = "Campinas"): Imovel {
  const id = proximoId++;
  return {
    id,
    apelido: `Imóvel ${id}`,
    tipo,
    status,
    valorAluguel,
    endereco: { logradouro: "Rua A", numero: "1", complemento: null, bairro: "Centro", cidade, uf: "SP", cep: "13010-100" },
    observacoes: null,
    localizacao: null,
    criadoEm: "2026-01-01T00:00:00Z",
    atualizadoEm: "2026-01-01T00:00:00Z",
  };
}

function inquilino(imovelId: number | null, dataEntrada: string | null): Inquilino {
  const id = proximoId++;
  return {
    id,
    nome: `Inquilino ${id}`,
    cpf: "529.982.247-25",
    email: null,
    telefone: null,
    imovel: imovelId ? { id: imovelId, apelido: "x" } : null,
    dataEntrada,
    observacoes: null,
    criadoEm: "2026-01-01T00:00:00Z",
    atualizadoEm: "2026-01-01T00:00:00Z",
  };
}

const HOJE = new Date(2026, 11, 16); // 16/12/2026

describe("calcularIndicadores", () => {
  const alugado1 = imovel("ALUGADO", 1000, "CASA");
  const alugado2 = imovel("ALUGADO", 2000, "APARTAMENTO", "Santos");
  const vago = imovel("VAGO", 500, "CASA");
  const vagoSemValor = imovel("VAGO", null, "TERRENO");
  const manutencao = imovel("EM_MANUTENCAO", 3000, "GALPAO");
  const imoveis = [alugado1, alugado2, vago, vagoSemValor, manutencao];

  const inquilinos = [
    inquilino(alugado1.id, "2026-06-16"), // 6 meses
    inquilino(alugado2.id, "2025-12-16"), // 12 meses
    inquilino(null, null), // cadastrado, sem imóvel
  ];

  const k = calcularIndicadores(imoveis, inquilinos, HOJE);

  it("conta os imóveis por status", () => {
    expect(k).toMatchObject({ total: 5, alugados: 2, vagos: 2, emManutencao: 1 });
  });

  it("calcula a ocupação sem contar os imóveis em manutenção", () => {
    // 2 alugados de 4 disponíveis (2 alugados + 2 vagos)
    expect(k.taxaDeOcupacao).toBe(0.5);
  });

  it("separa o aluguel recebido, o parado e o em manutenção", () => {
    expect(k.receitaMensal).toBe(3000);
    expect(k.receitaParada).toBe(500);
    expect(k.receitaEmManutencao).toBe(3000);
  });

  it("calcula o aluguel médio só entre os imóveis com valor", () => {
    expect(k.aluguelMedio).toBe((1000 + 2000 + 500 + 3000) / 4);
  });

  it("calcula o tempo médio de casa de quem mora em algum imóvel", () => {
    expect(k.moradores).toBe(2);
    expect(k.semImovel).toBe(1);
    expect(k.permanenciaMediaEmMeses).toBe(9);
  });

  it("agrupa o aluguel por tipo, do maior para o menor", () => {
    expect(k.porTipo.map((t) => t.tipo)).toEqual(["GALPAO", "APARTAMENTO", "CASA", "TERRENO"]);
    expect(k.porTipo.find((t) => t.tipo === "CASA")).toMatchObject({ recebido: 1000, parado: 500, manutencao: 0 });
  });

  it("agrupa os imóveis por cidade, com o status de cada um", () => {
    expect(k.porCidade[0]).toEqual({
      cidade: "Campinas/SP",
      valores: { ALUGADO: 1, VAGO: 2, EM_MANUTENCAO: 1 },
      total: 4,
    });
    expect(k.porCidade[1].cidade).toBe("Santos/SP");
  });

  it("conta as entradas dos últimos 12 meses, terminando no mês atual", () => {
    expect(k.entradas).toHaveLength(12);
    expect(k.entradas[0].rotuloLongo).toBe("jan/2026");
    expect(k.entradas[11].rotuloLongo).toBe("dez/2026");
    expect(k.entradas.find((e) => e.rotuloLongo === "jun/2026")?.valor).toBe(1);
    // A entrada de dez/2025 fica fora da janela.
    expect(k.entradas.reduce((soma, e) => soma + e.valor, 0)).toBe(1);
  });

  it("não quebra sem dados", () => {
    const vazio = calcularIndicadores([], [], HOJE);
    expect(vazio.taxaDeOcupacao).toBe(0);
    expect(vazio.aluguelMedio).toBeNull();
    expect(vazio.permanenciaMediaEmMeses).toBeNull();
  });
});

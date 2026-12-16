import { describe, expect, it } from "vitest";
import {
  cpfValido,
  data,
  dataHora,
  mascaraCep,
  mascaraCpf,
  mascaraTelefone,
  moeda,
  tamanhoArquivo,
} from "./formatar";

/* O Intl usa espaço não separável em "R$ 1.234,56"; normaliza para comparar. */
const semNbsp = (texto: string) => texto.replace(/ /g, " ");

describe("moeda", () => {
  it("formata em reais", () => {
    expect(semNbsp(moeda(1850.5))).toBe("R$ 1.850,50");
    expect(semNbsp(moeda(0))).toBe("R$ 0,00");
  });

  it("mostra travessão quando não há valor", () => {
    expect(moeda(null)).toBe("—");
    expect(moeda(undefined)).toBe("—");
  });
});

describe("data", () => {
  it("não volta um dia por causa do fuso (data sem hora é local)", () => {
    expect(data("2026-03-01")).toBe("01/03/2026");
  });

  it("aceita data com hora e ignora a hora", () => {
    expect(data("2026-12-31T23:59:00Z")).toBe("31/12/2026");
  });

  it("mostra travessão sem data", () => {
    expect(data(null)).toBe("—");
    expect(dataHora(undefined)).toBe("—");
  });
});

describe("tamanhoArquivo", () => {
  it("usa a unidade adequada", () => {
    expect(tamanhoArquivo(512)).toBe("512 B");
    expect(tamanhoArquivo(2048)).toBe("2 KB");
    expect(tamanhoArquivo(1.5 * 1024 * 1024)).toBe("1,5 MB");
  });
});

describe("máscaras", () => {
  it("CPF", () => {
    expect(mascaraCpf("529")).toBe("529");
    expect(mascaraCpf("5299822")).toBe("529.982.2");
    expect(mascaraCpf("52998224725")).toBe("529.982.247-25");
    expect(mascaraCpf("529.982.247-25999")).toBe("529.982.247-25");
  });

  it("CEP", () => {
    expect(mascaraCep("13010")).toBe("13010");
    expect(mascaraCep("13010100")).toBe("13010-100");
    expect(mascaraCep("abc13010-1009")).toBe("13010-100");
  });

  it("telefone fixo e celular", () => {
    expect(mascaraTelefone("")).toBe("");
    expect(mascaraTelefone("11")).toBe("(11");
    expect(mascaraTelefone("1132")).toBe("(11) 32");
    expect(mascaraTelefone("1132456789")).toBe("(11) 3245-6789");
    expect(mascaraTelefone("11987654321")).toBe("(11) 98765-4321");
  });
});

describe("cpfValido", () => {
  it.each(["529.982.247-25", "52998224725", "111.444.777-35"])("aceita %s", (cpf) => {
    expect(cpfValido(cpf)).toBe(true);
  });

  it.each(["529.982.247-24", "111.111.111-11", "123", ""])("recusa %s", (cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });
});

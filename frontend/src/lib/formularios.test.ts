import { describe, expect, it, vi } from "vitest";
import { ErroApi } from "@/api";
import { aplicarErrosDoBackend, comMascara, vazioParaNulo } from "./formularios";

describe("aplicarErrosDoBackend", () => {
  it("coloca cada erro de validação no seu campo e não devolve mensagem geral", () => {
    const setError = vi.fn();
    const erro = new ErroApi(400, {
      title: "Dados inválidos",
      erros: { cpf: "CPF inválido", "endereco.cep": "CEP inválido" },
    });

    expect(aplicarErrosDoBackend(erro, setError)).toBeUndefined();
    expect(setError).toHaveBeenCalledWith("cpf", { type: "servidor", message: "CPF inválido" });
    expect(setError).toHaveBeenCalledWith("endereco.cep", { type: "servidor", message: "CEP inválido" });
  });

  it("devolve o detalhe do backend quando o erro não é de campo", () => {
    const erro = new ErroApi(409, { title: "Conflito", detail: "Já existe um inquilino com este CPF" });
    expect(aplicarErrosDoBackend(erro, vi.fn())).toBe("Já existe um inquilino com este CPF");
  });

  it("explica quando o servidor nem respondeu", () => {
    expect(aplicarErrosDoBackend(new TypeError("fetch failed"), vi.fn())).toMatch(/servidor/);
  });
});

describe("vazioParaNulo", () => {
  it("troca texto vazio por null e apara os espaços", () => {
    expect(vazioParaNulo("")).toBeNull();
    expect(vazioParaNulo("   ")).toBeNull();
    expect(vazioParaNulo(undefined)).toBeNull();
    expect(vazioParaNulo("  Apto 3 ")).toBe("Apto 3");
  });
});

describe("comMascara", () => {
  it("aplica a máscara antes de repassar ao react-hook-form", () => {
    const onChange = vi.fn();
    const registro = comMascara({ name: "cep", onChange }, (t) => t.toUpperCase());
    const campo = { value: "abc" } as HTMLInputElement;

    registro.onChange({ target: campo });

    expect(campo.value).toBe("ABC");
    expect(onChange).toHaveBeenCalledOnce();
  });
});

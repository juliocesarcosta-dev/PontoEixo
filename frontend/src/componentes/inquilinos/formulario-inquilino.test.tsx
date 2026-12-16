import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import type { Imovel, InquilinoEntrada } from "@/api";
import { renderizar } from "@testes/renderizar";
import { servidor } from "@testes/servidor";
import { FormularioInquilino } from "./formulario-inquilino";

const imovel = (id: number, apelido: string, status: Imovel["status"]) => ({ id, apelido, status }) as Imovel;

function comImoveis() {
  servidor.use(
    http.get("/api/imoveis", () =>
      HttpResponse.json([imovel(1, "Apto 302", "VAGO"), imovel(2, "Casa Jardim", "EM_MANUTENCAO")]),
    ),
  );
}

function montar(onSalvar = vi.fn<(dados: InquilinoEntrada) => Promise<unknown>>().mockResolvedValue({}), imovelIdInicial?: number) {
  const resultado = renderizar(
    <FormularioInquilino rotuloSalvar="Salvar" urlCancelar="/inquilinos" onSalvar={onSalvar} imovelIdInicial={imovelIdInicial} />,
  );
  return { ...resultado, onSalvar };
}

describe("FormularioInquilino", () => {
  it("aplica a máscara e recusa CPF com dígito verificador errado", async () => {
    comImoveis();
    const { usuario } = montar();

    await usuario.type(screen.getByLabelText("Nome completo"), "João");
    await usuario.type(screen.getByLabelText("CPF"), "52998224724");
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    expect(screen.getByLabelText("CPF")).toHaveValue("529.982.247-24");
    expect(await screen.findByText("CPF inválido")).toBeInTheDocument();
  });

  it("não deixa escolher imóvel em manutenção", async () => {
    comImoveis();
    montar();

    const manutencao = await screen.findByRole("option", { name: /Casa Jardim/ });
    expect(manutencao).toBeDisabled();
    expect(screen.getByRole("option", { name: /Apto 302/ })).toBeEnabled();
  });

  it("já vem com o imóvel escolhido quando aberto pela tela do imóvel", async () => {
    comImoveis();
    montar(undefined, 1);
    expect(await screen.findByRole("option", { name: /Apto 302/, selected: true })).toBeInTheDocument();
  });

  it("envia os dados no formato do backend (vazio vira null)", async () => {
    comImoveis();
    const { usuario, onSalvar } = montar();

    await usuario.type(screen.getByLabelText("Nome completo"), "  João da Silva ");
    await usuario.type(screen.getByLabelText("CPF"), "52998224725");
    await usuario.type(screen.getByLabelText(/Telefone/), "11987654321");
    await usuario.selectOptions(await screen.findByLabelText("Imóvel onde mora"), "1");
    await usuario.type(screen.getByLabelText("Data de entrada"), "2026-03-10");
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    await vi.waitFor(() => expect(onSalvar).toHaveBeenCalledOnce());
    expect(onSalvar).toHaveBeenCalledWith({
      nome: "João da Silva",
      cpf: "529.982.247-25",
      email: null,
      telefone: "(11) 98765-4321",
      imovelId: 1,
      dataEntrada: "2026-03-10",
      observacoes: null,
    });
  });

  it("sem imóvel, não manda data de entrada", async () => {
    comImoveis();
    const { usuario, onSalvar } = montar();

    await usuario.type(screen.getByLabelText("Nome completo"), "Ana");
    await usuario.type(screen.getByLabelText("CPF"), "11144477735");
    await screen.findByRole("option", { name: /Apto 302/ });
    expect(screen.getByLabelText("Data de entrada")).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    await vi.waitFor(() => expect(onSalvar).toHaveBeenCalledOnce());
    expect(onSalvar.mock.calls[0][0]).toMatchObject({ imovelId: null, dataEntrada: null });
  });

  it("mostra a mensagem geral quando o backend recusa por regra de negócio", async () => {
    comImoveis();
    const { ErroApi } = await import("@/api");
    const onSalvar = vi.fn().mockRejectedValue(new ErroApi(409, { title: "Conflito", detail: "Já existe um inquilino com este CPF" }));
    const { usuario } = montar(onSalvar);

    await usuario.type(screen.getByLabelText("Nome completo"), "Ana");
    await usuario.type(screen.getByLabelText("CPF"), "11144477735");
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Já existe um inquilino com este CPF");
  });
});

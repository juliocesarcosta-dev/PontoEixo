import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import type { ImovelEntrada, Localizacao } from "@/api";
import { renderizar } from "@testes/renderizar";
import { servidor } from "@testes/servidor";
import { FormularioImovel } from "./formulario-imovel";

// O mapa (Leaflet) não roda no jsdom: um botão faz o papel de "clicar no mapa".
vi.mock("@/componentes/mapa", () => ({
  SeletorDeLocalizacao: ({ valor, aoMudar }: { valor: Localizacao | null; aoMudar: (l: Localizacao) => void }) => (
    <button type="button" onClick={() => aoMudar({ latitude: -22.9, longitude: -47.06 })}>
      mapa {valor ? `${valor.latitude},${valor.longitude}` : "vazio"}
    </button>
  ),
}));

const VIACEP = "https://viacep.com.br/ws/:cep/json/";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";

function montar() {
  const onSalvar = vi.fn<(dados: ImovelEntrada) => Promise<unknown>>().mockResolvedValue({});
  return { ...renderizar(<FormularioImovel rotuloSalvar="Salvar" urlCancelar="/imoveis" onSalvar={onSalvar} />), onSalvar };
}

async function preencherBasico(usuario: ReturnType<typeof renderizar>["usuario"]) {
  await usuario.type(screen.getByLabelText("Nome do imóvel"), "Apto Centro");
  await usuario.selectOptions(screen.getByLabelText("Tipo"), "APARTAMENTO");
  await usuario.type(screen.getByLabelText(/Aluguel/), "1850,50");
}

describe("FormularioImovel", () => {
  it("com o CEP completo, preenche rua, bairro, cidade e UF", async () => {
    servidor.use(
      http.get(VIACEP, () =>
        HttpResponse.json({ logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" }),
      ),
    );
    const { usuario } = montar();

    await usuario.type(screen.getByLabelText("CEP"), "01310100");

    expect(screen.getByLabelText("CEP")).toHaveValue("01310-100");
    await vi.waitFor(() => expect(screen.getByLabelText("Rua")).toHaveValue("Avenida Paulista"));
    expect(screen.getByLabelText("Bairro")).toHaveValue("Bela Vista");
    expect(screen.getByLabelText("Cidade")).toHaveValue("São Paulo");
    expect(screen.getByLabelText("UF")).toHaveValue("SP");
  });

  it("avisa quando o CEP não existe", async () => {
    servidor.use(http.get(VIACEP, () => HttpResponse.json({ erro: true })));
    const { usuario } = montar();

    await usuario.type(screen.getByLabelText("CEP"), "99999999");

    expect(await screen.findByText(/CEP não encontrado/)).toBeInTheDocument();
  });

  it("sem pino marcado, procura o local pelo endereço ao salvar e envia o valor em número", async () => {
    servidor.use(
      http.get(VIACEP, () =>
        HttpResponse.json({ logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" }),
      ),
      http.get(NOMINATIM, () => HttpResponse.json([{ lat: "-23.56", lon: "-46.65" }])),
    );
    const { usuario, onSalvar } = montar();

    await preencherBasico(usuario);
    await usuario.type(screen.getByLabelText("CEP"), "01310100");
    await vi.waitFor(() => expect(screen.getByLabelText("Rua")).toHaveValue("Avenida Paulista"));
    await usuario.type(screen.getByLabelText("Número"), "1000");
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    await vi.waitFor(() => expect(onSalvar).toHaveBeenCalledOnce());
    expect(onSalvar).toHaveBeenCalledWith({
      apelido: "Apto Centro",
      tipo: "APARTAMENTO",
      valorAluguel: 1850.5,
      endereco: {
        cep: "01310-100",
        logradouro: "Avenida Paulista",
        numero: "1000",
        complemento: null,
        bairro: "Bela Vista",
        cidade: "São Paulo",
        uf: "SP",
      },
      observacoes: null,
      localizacao: { latitude: -23.56, longitude: -46.65 },
    });
  });

  it("usa o ponto marcado no mapa, sem consultar o endereço", async () => {
    servidor.use(
      http.get(VIACEP, () => HttpResponse.json({ logradouro: "Rua A", bairro: "Centro", localidade: "Campinas", uf: "SP" })),
    );
    const { usuario, onSalvar } = montar();

    await preencherBasico(usuario);
    await usuario.type(screen.getByLabelText("CEP"), "13010100");
    await vi.waitFor(() => expect(screen.getByLabelText("Rua")).toHaveValue("Rua A"));
    await usuario.type(screen.getByLabelText("Número"), "5");
    await usuario.click(screen.getByRole("button", { name: /mapa vazio/ }));
    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    // Sem handler do Nominatim: se ele fosse chamado, o MSW falharia o teste.
    await vi.waitFor(() => expect(onSalvar).toHaveBeenCalledOnce());
    expect(onSalvar.mock.calls[0][0].localizacao).toEqual({ latitude: -22.9, longitude: -47.06 });
  });

  it("valida os campos obrigatórios", async () => {
    const { usuario, onSalvar } = montar();

    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Dê um nome para reconhecer o imóvel")).toBeInTheDocument();
    expect(screen.getByText("CEP no formato 00000-000")).toBeInTheDocument();
    expect(screen.getByText("Escolha o estado")).toBeInTheDocument();
    expect(onSalvar).not.toHaveBeenCalled();
  });
});

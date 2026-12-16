import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { servidor } from "@testes/servidor";
import { buscarCep, localizarEndereco } from "./enderecos";

const VIACEP = "https://viacep.com.br/ws/:cep/json/";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";

describe("buscarCep", () => {
  it("traz rua, bairro, cidade e UF do ViaCEP", async () => {
    servidor.use(
      http.get(VIACEP, ({ params }) =>
        params.cep === "01310100"
          ? HttpResponse.json({ logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" })
          : HttpResponse.json({ erro: true }),
      ),
    );

    await expect(buscarCep("01310-100")).resolves.toEqual({
      logradouro: "Avenida Paulista",
      bairro: "Bela Vista",
      cidade: "São Paulo",
      uf: "SP",
    });
  });

  it("devolve null quando o CEP não existe", async () => {
    servidor.use(http.get(VIACEP, () => HttpResponse.json({ erro: "true" })));
    await expect(buscarCep("99999-999")).resolves.toBeNull();
  });

  it("nem consulta com CEP incompleto", async () => {
    // Sem resposta registrada: se consultasse, o MSW falharia o teste.
    await expect(buscarCep("01310")).resolves.toBeNull();
  });

  it("devolve null se o serviço estiver fora do ar", async () => {
    servidor.use(http.get(VIACEP, () => HttpResponse.error()));
    await expect(buscarCep("01310-100")).resolves.toBeNull();
  });
});

describe("localizarEndereco", () => {
  const endereco = { logradouro: "Avenida Paulista", numero: "1000", cidade: "São Paulo", uf: "SP", cep: "01310-100" };

  it("procura pela rua e número e devolve latitude e longitude", async () => {
    let busca: URLSearchParams | undefined;
    servidor.use(
      http.get(NOMINATIM, ({ request }) => {
        busca = new URL(request.url).searchParams;
        return HttpResponse.json([{ lat: "-23.5649", lon: "-46.6519" }]);
      }),
    );

    await expect(localizarEndereco(endereco)).resolves.toEqual({ latitude: -23.5649, longitude: -46.6519 });
    expect(busca?.get("street")).toBe("1000 Avenida Paulista");
    expect(busca?.get("countrycodes")).toBe("br");
    expect(busca?.get("limit")).toBe("1");
  });

  it("sem resultado pela rua, tenta pelo CEP", async () => {
    servidor.use(
      http.get(NOMINATIM, ({ request }) => {
        const busca = new URL(request.url).searchParams;
        return HttpResponse.json(busca.has("postalcode") ? [{ lat: "-23.56", lon: "-46.65" }] : []);
      }),
    );

    await expect(localizarEndereco(endereco)).resolves.toEqual({ latitude: -23.56, longitude: -46.65 });
  });

  it("devolve null quando nada é encontrado ou o serviço falha", async () => {
    servidor.use(http.get(NOMINATIM, () => HttpResponse.json([])));
    await expect(localizarEndereco(endereco)).resolves.toBeNull();

    servidor.use(http.get(NOMINATIM, () => HttpResponse.error()));
    await expect(localizarEndereco(endereco)).resolves.toBeNull();
  });
});

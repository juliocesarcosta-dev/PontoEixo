import type { Endereco, Localizacao } from "./tipos";

/**
 * Serviços públicos de endereço, chamados direto do navegador (não passam pelo
 * backend, porque não envolvem dados guardados no sistema):
 *
 * - ViaCEP: preenche rua, bairro, cidade e UF a partir do CEP.
 * - Nominatim (OpenStreetMap): acha latitude e longitude a partir do endereço.
 *   A política de uso pede no máximo 1 requisição por segundo; aqui só há uma
 *   por ação do usuário.
 */

export type EnderecoDoCep = Pick<Endereco, "logradouro" | "bairro" | "cidade" | "uf">;

/** Devolve null quando o CEP não existe ou o serviço não respondeu. */
export async function buscarCep(cep: string, sinal?: AbortSignal): Promise<EnderecoDoCep | null> {
  const digitos = cep.replace(/\D/g, "");
  if (digitos.length !== 8) return null;
  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, { signal: sinal });
    if (!resposta.ok) return null;
    const dados = (await resposta.json()) as {
      erro?: boolean | string;
      logradouro?: string;
      bairro?: string;
      localidade?: string;
      uf?: string;
    };
    if (dados.erro) return null;
    return {
      logradouro: dados.logradouro ?? "",
      bairro: dados.bairro ?? "",
      cidade: dados.localidade ?? "",
      uf: dados.uf ?? "",
    };
  } catch {
    return null;
  }
}

type ResultadoNominatim = { lat: string; lon: string };

async function consultarNominatim(parametros: Record<string, string>, sinal?: AbortSignal) {
  const busca = new URLSearchParams({ format: "jsonv2", limit: "1", countrycodes: "br", ...parametros });
  const resposta = await fetch(`https://nominatim.openstreetmap.org/search?${busca}`, {
    signal: sinal,
    headers: { "Accept-Language": "pt-BR" },
  });
  if (!resposta.ok) return null;
  const [primeiro] = (await resposta.json()) as ResultadoNominatim[];
  return primeiro ? { latitude: Number(primeiro.lat), longitude: Number(primeiro.lon) } : null;
}

/**
 * Procura a posição do endereço: primeiro com a rua e o número; se não achar,
 * só com o CEP e a cidade (fica no centro do bairro, e o usuário ajusta o pino).
 */
export async function localizarEndereco(
  endereco: Pick<Endereco, "logradouro" | "numero" | "cidade" | "uf" | "cep">,
  sinal?: AbortSignal,
): Promise<Localizacao | null> {
  try {
    const completo = await consultarNominatim(
      {
        street: `${endereco.numero} ${endereco.logradouro}`.trim(),
        city: endereco.cidade,
        state: endereco.uf,
        country: "Brasil",
      },
      sinal,
    );
    if (completo) return completo;
    return await consultarNominatim(
      { postalcode: endereco.cep, city: endereco.cidade, state: endereco.uf, country: "Brasil" },
      sinal,
    );
  } catch {
    return null;
  }
}

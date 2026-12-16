import { requisicao } from "./cliente";
import type { Inquilino, InquilinoEntrada } from "./tipos";

export const inquilinosApi = {
  listar: (imovelId?: number) =>
    requisicao<Inquilino[]>("/inquilinos", { parametros: { imovelId } }),

  buscar: (id: number) => requisicao<Inquilino>(`/inquilinos/${id}`),

  criar: (dados: InquilinoEntrada) =>
    requisicao<Inquilino>("/inquilinos", { metodo: "POST", corpo: dados }),

  atualizar: (id: number, dados: InquilinoEntrada) =>
    requisicao<Inquilino>(`/inquilinos/${id}`, { metodo: "PUT", corpo: dados }),

  /** O inquilino sai do imóvel, mas continua cadastrado. */
  registrarSaida: (id: number) =>
    requisicao<Inquilino>(`/inquilinos/${id}/saida`, { metodo: "POST" }),

  remover: (id: number) => requisicao<void>(`/inquilinos/${id}`, { metodo: "DELETE" }),
};

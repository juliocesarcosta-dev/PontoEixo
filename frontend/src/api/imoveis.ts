import { requisicao } from "./cliente";
import type { Imovel, ImovelEntrada, ResumoImoveis, StatusImovel } from "./tipos";

export const imoveisApi = {
  listar: (status?: StatusImovel) => requisicao<Imovel[]>("/imoveis", { parametros: { status } }),

  resumo: () => requisicao<ResumoImoveis>("/imoveis/resumo"),

  buscar: (id: number) => requisicao<Imovel>(`/imoveis/${id}`),

  criar: (dados: ImovelEntrada) => requisicao<Imovel>("/imoveis", { metodo: "POST", corpo: dados }),

  atualizar: (id: number, dados: ImovelEntrada) =>
    requisicao<Imovel>(`/imoveis/${id}`, { metodo: "PUT", corpo: dados }),

  /** Só EM_MANUTENCAO ou VAGO: ALUGADO depende dos inquilinos. */
  alterarStatus: (id: number, status: Extract<StatusImovel, "EM_MANUTENCAO" | "VAGO">) =>
    requisicao<Imovel>(`/imoveis/${id}/status`, { metodo: "PATCH", corpo: { status } }),

  remover: (id: number) => requisicao<void>(`/imoveis/${id}`, { metodo: "DELETE" }),
};

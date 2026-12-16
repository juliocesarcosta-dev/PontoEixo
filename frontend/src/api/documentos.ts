import { requisicao, urlDaApi } from "./cliente";
import type { Documento, TipoDocumento } from "./tipos";

export const documentosApi = {
  listar: (filtros: { tipo?: TipoDocumento; inquilinoId?: number } = {}) =>
    requisicao<Documento[]>("/documentos", { parametros: filtros }),

  enviarContrato: (inquilinoId: number, arquivo: File) => {
    const formulario = new FormData();
    formulario.append("arquivo", arquivo);
    return requisicao<Documento>(`/inquilinos/${inquilinoId}/contratos`, {
      metodo: "POST",
      corpo: formulario,
    });
  },

  salvarRelatorioNoDrive: () =>
    requisicao<Documento>("/relatorios/imoveis/drive", { metodo: "POST" }),

  gerarBackup: () => requisicao<Documento>("/backups", { metodo: "POST" }),

  /** Link de download direto do CSV (o navegador manda o cookie de sessão). */
  urlRelatorioCsv: urlDaApi("/relatorios/imoveis"),
};

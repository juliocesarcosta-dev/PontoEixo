import { requisicao } from "./cliente";
import type { StatusDrive } from "./tipos";

export const driveApi = {
  status: () => requisicao<StatusDrive>("/drive/conexao"),

  /** Devolve a URL do Google para onde o usuário deve ser levado. */
  iniciarConexao: () =>
    requisicao<{ urlAutorizacao: string }>("/drive/conexao", { metodo: "POST" }),

  desconectar: () => requisicao<void>("/drive/conexao", { metodo: "DELETE" }),
};

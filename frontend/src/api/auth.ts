import { requisicao } from "./cliente";
import type { Usuario } from "./tipos";

export const authApi = {
  usuarioAtual: () => requisicao<Usuario>("/auth/me"),

  login: (dados: { email: string; senha: string }) =>
    requisicao<Usuario>("/auth/login", { metodo: "POST", corpo: dados }),

  registrar: (dados: { nome: string; email: string; senha: string }) =>
    requisicao<Usuario>("/auth/registro", { metodo: "POST", corpo: dados }),

  logout: () => requisicao<void>("/auth/logout", { metodo: "POST" }),
};

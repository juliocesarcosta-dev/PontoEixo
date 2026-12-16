import { setupServer } from "msw/node";

/**
 * Servidor falso de API (MSW). Cada teste registra as respostas de que precisa
 * com `servidor.use(http.get(...))`. Requisição sem resposta registrada falha o
 * teste: nada sai para a rede de verdade.
 */
export const servidor = setupServer();

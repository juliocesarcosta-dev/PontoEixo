/**
 * Módulo de imóveis.
 * <p>
 * Regras de status:
 * <ul>
 *   <li>Todo imóvel novo começa {@link pontoeixo.backend.imovel.StatusImovel#VAGO VAGO}.</li>
 *   <li>Ele vira {@code ALUGADO} quando o primeiro inquilino é vinculado e
 *       volta a {@code VAGO} quando o último sai. Isso é feito pelo módulo de
 *       inquilinos, que chama {@link pontoeixo.backend.imovel.ImovelService#registrarEntrada}
 *       e {@link pontoeixo.backend.imovel.ImovelService#registrarSaida}.</li>
 *   <li>Só um imóvel vago pode entrar em manutenção, e um imóvel em manutenção
 *       não recebe inquilinos.</li>
 *   <li>Um imóvel alugado não pode ser removido.</li>
 * </ul>
 * API pública: {@link pontoeixo.backend.imovel.ImovelService} e os DTOs.
 */
package pontoeixo.backend.imovel;

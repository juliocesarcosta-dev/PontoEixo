/**
 * Módulo de usuários e autenticação.
 * <p>
 * O usuário do sistema é o proprietário dos imóveis. O login é baseado em
 * sessão (cookie {@code PONTOEIXO_SESSAO}); as sessões ficam no PostgreSQL via
 * Spring Session JDBC, então sobrevivem a reinícios da aplicação.
 * <p>
 * API pública para os outros módulos: {@link pontoeixo.backend.usuario.UsuarioAutenticado}.
 */
package pontoeixo.backend.usuario;

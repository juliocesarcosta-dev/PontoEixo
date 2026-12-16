package pontoeixo.backend.drive;

import java.time.Instant;

/**
 * @param disponivel se a integração está configurada no servidor
 * @param conectado  se o usuário já conectou o Drive dele
 */
public record StatusConexaoDrive(boolean disponivel, boolean conectado, Instant conectadoEm) {
}

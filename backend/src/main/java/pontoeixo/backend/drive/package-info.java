/**
 * Integração com o Google Drive do próprio usuário.
 * <p>
 * Fluxo de conexão (OAuth 2.0, authorization code):
 * <ol>
 *   <li>O frontend chama {@code POST /api/drive/conexao} e recebe a URL de consentimento do Google.</li>
 *   <li>O usuário autoriza; o Google redireciona para {@code GET /api/drive/callback?code=...&state=...}.</li>
 *   <li>O backend troca o {@code code} por um refresh token e o guarda <b>criptografado</b>
 *       (AES-256-GCM) na tabela {@code conexoes_drive}.</li>
 * </ol>
 * O escopo pedido é só {@code drive.file}: o sistema vê apenas os arquivos que ele mesmo criou.
 * Tudo vai para uma pasta "PontoEixo" no Drive do usuário.
 * <p>
 * API pública: {@link pontoeixo.backend.drive.DriveService}.
 */
package pontoeixo.backend.drive;

package pontoeixo.backend.drive;

/**
 * Um arquivo salvo no Drive do usuário.
 *
 * @param id   id do arquivo no Google Drive
 * @param link link para abrir o arquivo no navegador
 */
public record ArquivoDrive(String id, String nome, String link) {
}

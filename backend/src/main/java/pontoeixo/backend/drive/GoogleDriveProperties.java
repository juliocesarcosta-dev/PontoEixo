package pontoeixo.backend.drive;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Configuração da integração, lida de {@code pontoeixo.google-drive.*} no application.yaml.
 *
 * @param clientId           OAuth client id do Google Cloud Console
 * @param clientSecret       OAuth client secret
 * @param redirectUri        URL de callback cadastrada no Google (aponta para /api/drive/callback)
 * @param urlRetornoFrontend para onde o usuário volta depois de conectar
 * @param nomePasta          pasta criada no Drive do usuário
 * @param chaveCriptografia  senha usada para criptografar os refresh tokens
 * @param saltCriptografia   salt em hexadecimal (ex.: {@code openssl rand -hex 16})
 */
@ConfigurationProperties("pontoeixo.google-drive")
record GoogleDriveProperties(
        String clientId,
        String clientSecret,
        String redirectUri,
        @DefaultValue("http://localhost:3000/configuracoes") String urlRetornoFrontend,
        @DefaultValue("PontoEixo") String nomePasta,
        String chaveCriptografia,
        String saltCriptografia,
        @DefaultValue Urls urls) {

    boolean configurado() {
        return preenchido(clientId) && preenchido(clientSecret) && preenchido(redirectUri)
                && preenchido(chaveCriptografia) && preenchido(saltCriptografia);
    }

    private static boolean preenchido(String valor) {
        return valor != null && !valor.isBlank();
    }

    /** Endereços do Google. Só mudam nos testes. */
    record Urls(
            @DefaultValue("https://accounts.google.com/o/oauth2/v2/auth") String autorizacao,
            @DefaultValue("https://oauth2.googleapis.com/token") String token,
            @DefaultValue("https://oauth2.googleapis.com/revoke") String revogacao,
            @DefaultValue("https://www.googleapis.com/drive/v3") String api,
            @DefaultValue("https://www.googleapis.com/upload/drive/v3") String upload) {
    }
}

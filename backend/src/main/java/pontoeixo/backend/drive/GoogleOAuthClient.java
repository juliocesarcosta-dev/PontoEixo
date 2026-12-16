package pontoeixo.backend.drive;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;
import pontoeixo.backend.compartilhado.IntegracaoExternaException;

/** Conversa com o servidor OAuth 2.0 do Google. */
@Component
class GoogleOAuthClient {

    static final String ESCOPO_DRIVE_FILE = "https://www.googleapis.com/auth/drive.file";

    private final GoogleDriveProperties propriedades;
    private final RestClient http;

    GoogleOAuthClient(GoogleDriveProperties propriedades, RestClient.Builder construtor) {
        this.propriedades = propriedades;
        this.http = construtor.build();
    }

    /**
     * URL da tela de consentimento. {@code access_type=offline} pede um refresh
     * token e {@code prompt=consent} garante que ele venha mesmo quando o
     * usuário já autorizou antes.
     */
    String urlDeAutorizacao(String state) {
        return UriComponentsBuilder.fromUriString(propriedades.urls().autorizacao())
                .queryParam("client_id", propriedades.clientId())
                .queryParam("redirect_uri", propriedades.redirectUri())
                .queryParam("response_type", "code")
                .queryParam("scope", ESCOPO_DRIVE_FILE)
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("state", state)
                .encode()
                .toUriString();
    }

    /** Troca o código do callback por tokens. */
    Tokens trocarCodigo(String codigo) {
        MultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
        formulario.add("code", codigo);
        formulario.add("client_id", propriedades.clientId());
        formulario.add("client_secret", propriedades.clientSecret());
        formulario.add("redirect_uri", propriedades.redirectUri());
        formulario.add("grant_type", "authorization_code");
        return pedirTokens(formulario, "Não foi possível concluir a conexão com o Google Drive");
    }

    /** Gera um access token novo (dura cerca de 1 hora) a partir do refresh token. */
    String novoAccessToken(String refreshToken) {
        MultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
        formulario.add("refresh_token", refreshToken);
        formulario.add("client_id", propriedades.clientId());
        formulario.add("client_secret", propriedades.clientSecret());
        formulario.add("grant_type", "refresh_token");
        return pedirTokens(formulario, "O acesso ao Google Drive expirou ou foi revogado. Conecte de novo")
                .accessToken();
    }

    /** Revoga o token no Google. Falhas são ignoradas: a conexão local é apagada de qualquer jeito. */
    void revogar(String token) {
        MultiValueMap<String, String> formulario = new LinkedMultiValueMap<>();
        formulario.add("token", token);
        try {
            http.post()
                    .uri(propriedades.urls().revogacao())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formulario)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ignorada) {
            // o token pode já ter sido revogado pelo próprio usuário
        }
    }

    private Tokens pedirTokens(MultiValueMap<String, String> formulario, String mensagemDeErro) {
        try {
            Tokens tokens = http.post()
                    .uri(propriedades.urls().token())
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formulario)
                    .retrieve()
                    .body(Tokens.class);
            if (tokens == null || tokens.accessToken() == null) {
                throw new IntegracaoExternaException(mensagemDeErro, null);
            }
            return tokens;
        } catch (RestClientException erro) {
            throw new IntegracaoExternaException(mensagemDeErro, erro);
        }
    }

    record Tokens(
            @JsonProperty("access_token") String accessToken,
            @JsonProperty("refresh_token") String refreshToken,
            @JsonProperty("expires_in") Long expiraEmSegundos,
            @JsonProperty("scope") String escopos) {

        /**
         * Na tela de consentimento o usuário pode desmarcar a permissão do
         * Drive e mesmo assim concluir. Aí o Google devolve tokens que não
         * servem para nada no Drive.
         */
        boolean permiteDriveFile() {
            return escopos == null || java.util.Arrays.asList(escopos.split(" ")).contains(ESCOPO_DRIVE_FILE);
        }
    }
}

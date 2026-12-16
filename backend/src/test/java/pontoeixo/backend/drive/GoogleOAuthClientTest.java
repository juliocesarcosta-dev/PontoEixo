package pontoeixo.backend.drive;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withBadRequest;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import pontoeixo.backend.compartilhado.IntegracaoExternaException;

/** O cliente OAuth contra um servidor HTTP simulado (MockRestServiceServer). */
class GoogleOAuthClientTest {

    private MockRestServiceServer google;
    private GoogleOAuthClient cliente;

    @BeforeEach
    void preparar() {
        RestClient.Builder construtor = RestClient.builder();
        google = MockRestServiceServer.bindTo(construtor).build();
        cliente = new GoogleOAuthClient(PropriedadesDeTeste.configuradas(), construtor);
    }

    @Test
    void montaAUrlDeConsentimentoPedindoSoODriveFile() {
        String url = cliente.urlDeAutorizacao("estado-123");

        assertThat(url).startsWith("https://accounts.google.test/auth?")
                .contains("client_id=id-do-cliente")
                .contains("redirect_uri=http://localhost:8080/api/drive/callback")
                .contains("scope=https://www.googleapis.com/auth/drive.file")
                .contains("access_type=offline")
                .contains("prompt=consent")
                .contains("state=estado-123");
    }

    @Test
    void trocaOCodigoPorTokens() {
        google.expect(requestTo("https://oauth2.google.test/token"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().formDataContains(java.util.Map.of(
                        "code", "codigo-do-google", "grant_type", "authorization_code")))
                .andRespond(withSuccess("""
                        {"access_token": "acesso", "refresh_token": "renovacao", "expires_in": 3599}
                        """, MediaType.APPLICATION_JSON));

        GoogleOAuthClient.Tokens tokens = cliente.trocarCodigo("codigo-do-google");

        assertThat(tokens.accessToken()).isEqualTo("acesso");
        assertThat(tokens.refreshToken()).isEqualTo("renovacao");
        google.verify();
    }

    @Test
    void refreshTokenRevogadoViraErroDeIntegracao() {
        google.expect(requestTo("https://oauth2.google.test/token"))
                .andRespond(withBadRequest().body("{\"error\": \"invalid_grant\"}")
                        .contentType(MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> cliente.novoAccessToken("token-revogado"))
                .isInstanceOf(IntegracaoExternaException.class)
                .hasMessageContaining("Conecte de novo");
    }

    @Test
    void revogarIgnoraErroDoGoogle() {
        google.expect(requestTo("https://oauth2.google.test/revoke")).andRespond(withBadRequest());
        cliente.revogar("token");
        google.verify();
    }
}

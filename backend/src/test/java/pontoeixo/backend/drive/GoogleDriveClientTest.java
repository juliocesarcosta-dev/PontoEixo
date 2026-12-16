package pontoeixo.backend.drive;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import pontoeixo.backend.compartilhado.IntegracaoExternaException;
import tools.jackson.databind.json.JsonMapper;

class GoogleDriveClientTest {

    private MockRestServiceServer google;
    private GoogleDriveClient cliente;

    @BeforeEach
    void preparar() {
        RestClient.Builder construtor = RestClient.builder();
        google = MockRestServiceServer.bindTo(construtor).build();
        cliente = new GoogleDriveClient(PropriedadesDeTeste.configuradas(), construtor, JsonMapper.builder().build());
    }

    @Test
    void criaAPasta() {
        google.expect(requestTo("https://drive.google.test/v3/files?fields=id"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer acesso"))
                .andRespond(withSuccess("{\"id\": \"pasta-1\"}", MediaType.APPLICATION_JSON));

        assertThat(cliente.criarPasta("acesso", "PontoEixo")).isEqualTo("pasta-1");
    }

    @Test
    void repassaOMotivoQueOGoogleDeuParaOErro() {
        google.expect(requestTo("https://drive.google.test/v3/files?fields=id"))
                .andRespond(withStatus(HttpStatus.FORBIDDEN).contentType(MediaType.APPLICATION_JSON).body("""
                        {"error": {"code": 403, "status": "PERMISSION_DENIED",
                                   "message": "Google Drive API has not been used in project 123 before or it is disabled."}}
                        """));

        assertThatThrownBy(() -> cliente.criarPasta("acesso", "PontoEixo"))
                .isInstanceOf(IntegracaoExternaException.class)
                .hasMessage("Não foi possível criar a pasta no Google Drive (HTTP 403): "
                        + "Google Drive API has not been used in project 123 before or it is disabled.");
    }

    @Test
    void enviaMetadadosEConteudoNoMesmoUpload() {
        google.expect(requestTo(
                        "https://drive.google.test/upload/v3/files?uploadType=multipart&fields=id,name,webViewLink"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(requisicao -> {
                    String corpo = ((MockClientHttpRequest) requisicao).getBodyAsString(StandardCharsets.UTF_8);
                    assertThat(requisicao.getHeaders().getContentType().toString()).startsWith("multipart/related");
                    assertThat(corpo).contains("\"name\":\"contrato.pdf\"").contains("\"parents\":[\"pasta-1\"]")
                            .contains("Content-Type: application/pdf").contains("conteúdo do pdf");
                })
                .andRespond(withSuccess("""
                        {"id": "arq-9", "name": "contrato.pdf", "webViewLink": "https://drive.google.com/file/d/arq-9"}
                        """, MediaType.APPLICATION_JSON));

        GoogleDriveClient.ArquivoCriado arquivo = cliente.enviarArquivo("acesso", "pasta-1", "contrato.pdf",
                "application/pdf", "conteúdo do pdf".getBytes(StandardCharsets.UTF_8));

        assertThat(arquivo.id()).isEqualTo("arq-9");
        assertThat(arquivo.link()).isEqualTo("https://drive.google.com/file/d/arq-9");
    }

    @Test
    void pastaApagadaNoDriveViraExcecaoPropria() {
        google.expect(requestTo(org.hamcrest.Matchers.startsWith("https://drive.google.test/upload")))
                .andRespond(withResourceNotFound());

        assertThatThrownBy(() -> cliente.enviarArquivo("acesso", "pasta-apagada", "a.csv", "text/csv", new byte[] {1}))
                .isInstanceOf(GoogleDriveClient.PastaNaoEncontradaException.class);
    }

    @Test
    void erroDoGoogleViraErroDeIntegracao() {
        google.expect(requestTo(org.hamcrest.Matchers.startsWith("https://drive.google.test/upload")))
                .andRespond(withServerError());

        assertThatThrownBy(() -> cliente.enviarArquivo("acesso", "pasta", "a.csv", "text/csv", new byte[] {1}))
                .isInstanceOf(IntegracaoExternaException.class);
    }
}

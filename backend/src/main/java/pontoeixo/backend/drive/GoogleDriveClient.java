package pontoeixo.backend.drive;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import pontoeixo.backend.compartilhado.IntegracaoExternaException;
import tools.jackson.databind.json.JsonMapper;

/** Chamadas à API REST do Google Drive v3. */
@Component
class GoogleDriveClient {

    static final String TIPO_PASTA = "application/vnd.google-apps.folder";

    private final GoogleDriveProperties propriedades;
    private final RestClient http;
    private final JsonMapper json;

    GoogleDriveClient(GoogleDriveProperties propriedades, RestClient.Builder construtor, JsonMapper json) {
        this.propriedades = propriedades;
        this.http = construtor.build();
        this.json = json;
    }

    String criarPasta(String accessToken, String nome) {
        try {
            ArquivoCriado pasta = http.post()
                    .uri(propriedades.urls().api() + "/files?fields=id")
                    .headers(cabecalhos -> cabecalhos.setBearerAuth(accessToken))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("name", nome, "mimeType", TIPO_PASTA))
                    .retrieve()
                    .body(ArquivoCriado.class);
            return pasta.id();
        } catch (RestClientException erro) {
            throw falha("Não foi possível criar a pasta no Google Drive", erro);
        }
    }

    /**
     * Envia um arquivo com upload "multipart/related": uma parte com os
     * metadados em JSON (nome, pasta) e outra com o conteúdo.
     *
     * @throws PastaNaoEncontradaException se a pasta foi apagada no Drive
     */
    ArquivoCriado enviarArquivo(String accessToken, String pastaId, String nome, String tipo, byte[] conteudo) {
        String fronteira = "pontoeixo-" + UUID.randomUUID();
        byte[] corpo = montarMultipart(fronteira, Map.of("name", nome, "parents", List.of(pastaId)), tipo, conteudo);
        try {
            return http.post()
                    .uri(propriedades.urls().upload() + "/files?uploadType=multipart&fields=id,name,webViewLink")
                    .headers(cabecalhos -> cabecalhos.setBearerAuth(accessToken))
                    .contentType(MediaType.parseMediaType("multipart/related; boundary=" + fronteira))
                    .body(corpo)
                    .retrieve()
                    .body(ArquivoCriado.class);
        } catch (HttpClientErrorException.NotFound erro) {
            throw new PastaNaoEncontradaException();
        } catch (RestClientException erro) {
            throw falha("Não foi possível enviar o arquivo ao Google Drive", erro);
        }
    }

    /**
     * Junta à mensagem o motivo que o próprio Google deu, que vem no corpo da
     * resposta de erro: {@code {"error": {"code": 403, "message": "..."}}}.
     * Sem isso, a mensagem diria só que falhou, sem dizer por quê.
     */
    private IntegracaoExternaException falha(String mensagem, RestClientException erro) {
        if (erro instanceof RestClientResponseException resposta) {
            String motivo = motivoDoGoogle(resposta.getResponseBodyAsString());
            String detalhe = mensagem + " (HTTP " + resposta.getStatusCode().value() + ")"
                    + (motivo.isBlank() ? "" : ": " + motivo);
            return new IntegracaoExternaException(detalhe, erro);
        }
        return new IntegracaoExternaException(mensagem, erro);
    }

    private String motivoDoGoogle(String corpo) {
        try {
            return json.readTree(corpo).path("error").path("message").asString("");
        } catch (RuntimeException corpoQueNaoEhJson) {
            return "";
        }
    }

    private byte[] montarMultipart(String fronteira, Map<String, Object> metadados, String tipo, byte[] conteudo) {
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        escrever(saida, "--" + fronteira + "\r\n");
        escrever(saida, "Content-Type: application/json; charset=UTF-8\r\n\r\n");
        escrever(saida, json.writeValueAsString(metadados) + "\r\n");
        escrever(saida, "--" + fronteira + "\r\n");
        escrever(saida, "Content-Type: " + tipo + "\r\n\r\n");
        saida.writeBytes(conteudo);
        escrever(saida, "\r\n--" + fronteira + "--\r\n");
        return saida.toByteArray();
    }

    private static void escrever(ByteArrayOutputStream saida, String texto) {
        saida.writeBytes(texto.getBytes(StandardCharsets.UTF_8));
    }

    record ArquivoCriado(String id, String name, @JsonProperty("webViewLink") String link) {
    }

    static class PastaNaoEncontradaException extends RuntimeException {
    }
}

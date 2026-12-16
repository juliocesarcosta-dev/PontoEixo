package pontoeixo.backend.drive;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import pontoeixo.backend.TesteDeIntegracao;

/** Rotas do Drive com a integração sem credenciais, que é o padrão local. */
class DriveIntegracaoTest extends TesteDeIntegracao {

    @Test
    void informaQueAIntegracaoNaoEstaConfigurada() throws Exception {
        Cookie sessao = novoUsuarioLogado();

        mockMvc.perform(get("/api/drive/conexao").cookie(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.disponivel").value(false))
                .andExpect(jsonPath("$.conectado").value(false));

        mockMvc.perform(post("/api/drive/conexao").cookie(sessao).with(csrf()))
                .andExpect(status().isUnprocessableContent());

        mockMvc.perform(post("/api/backups").cookie(sessao).with(csrf()))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    void callbackComStateErradoVoltaParaOFrontendComErro() throws Exception {
        Cookie sessao = novoUsuarioLogado();

        mockMvc.perform(get("/api/drive/callback").param("code", "abc").param("state", "forjado").cookie(sessao))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "http://localhost:3000/configuracoes?drive=erro"));
    }
}

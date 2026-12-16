package pontoeixo.backend.usuario;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import pontoeixo.backend.TesteDeIntegracao;

class AutenticacaoIntegracaoTest extends TesteDeIntegracao {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void registraFazLoginConsultaOUsuarioESai() throws Exception {
        mockMvc.perform(post("/api/auth/registro").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome": "Maria Souza", "email": "Maria.Souza@Teste.com", "senha": "minha-senha-123"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("maria.souza@teste.com"))
                .andExpect(jsonPath("$.senha").doesNotExist());

        Cookie sessao = login("MARIA.SOUZA@teste.com", "minha-senha-123");
        assertThat(sessao).isNotNull();
        assertThat(sessao.isHttpOnly()).isTrue();
        assertThat(sessao.getAttribute("SameSite")).isEqualTo("Lax");

        mockMvc.perform(get("/api/auth/me").cookie(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Maria Souza"));

        mockMvc.perform(post("/api/auth/logout").cookie(sessao).with(csrf()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/auth/me").cookie(sessao))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void guardaASessaoNoBancoSemOHashDaSenha() throws Exception {
        mockMvc.perform(post("/api/auth/registro").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome": "João", "email": "joao.sessao@teste.com", "senha": "minha-senha-123"}
                                """))
                .andExpect(status().isCreated());
        login("joao.sessao@teste.com", "minha-senha-123");

        Integer sessoes = jdbc.queryForObject(
                "select count(*) from spring_session where principal_name = ?", Integer.class,
                "joao.sessao@teste.com");
        assertThat(sessoes).isEqualTo(1);

        String hash = jdbc.queryForObject("select senha_hash from usuarios where email = ?", String.class,
                "joao.sessao@teste.com");
        byte[] contexto = jdbc.queryForObject("""
                select a.attribute_bytes from spring_session_attributes a
                join spring_session s on s.primary_id = a.session_primary_id
                where s.principal_name = ? and a.attribute_name = 'SPRING_SECURITY_CONTEXT'""",
                byte[].class, "joao.sessao@teste.com");
        assertThat(new String(contexto, java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain(hash);
    }

    @Test
    void naoPermiteDuasContasComOMesmoEmail() throws Exception {
        String corpo = """
                {"nome": "Ana", "email": "ana.duplicada@teste.com", "senha": "minha-senha-123"}
                """;
        mockMvc.perform(post("/api/auth/registro").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/auth/registro").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Já existe uma conta com este e-mail"));
    }

    @Test
    void validaOsDadosDoCadastro() throws Exception {
        mockMvc.perform(post("/api/auth/registro").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome": "", "email": "nao-e-email", "senha": "curta"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.nome").exists())
                .andExpect(jsonPath("$.erros.email").exists())
                .andExpect(jsonPath("$.erros.senha").value("deve ter entre 8 e 72 caracteres"));
    }

    @Test
    void recusaSenhaErrada() throws Exception {
        novoUsuarioLogado();
        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "ninguem@teste.com", "senha": "qualquer-coisa"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("E-mail ou senha inválidos"));
    }

    @Test
    void rotasProtegidasExigemLogin() throws Exception {
        mockMvc.perform(get("/api/imoveis")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/inquilinos")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/documentos")).andExpect(status().isUnauthorized());
    }

    @Test
    void requisicaoQueAlteraDadosSemTokenCsrfEhRecusada() throws Exception {
        Cookie sessao = novoUsuarioLogado();
        mockMvc.perform(post("/api/imoveis").cookie(sessao)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(imovelJson("Sem CSRF")))
                .andExpect(status().isForbidden());
    }

    @Test
    void entregaOCookieCsrfParaOFrontend() throws Exception {
        mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(header().stringValues("Set-Cookie",
                        org.hamcrest.Matchers.hasItem(org.hamcrest.Matchers.startsWith("XSRF-TOKEN="))))
                .andExpect(jsonPath("$.cabecalho").value("X-XSRF-TOKEN"));
    }

    @Test
    void healthCheckEhPublico() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }
}

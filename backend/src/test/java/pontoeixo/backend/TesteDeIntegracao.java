package pontoeixo.backend;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Arrays;
import java.util.UUID;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Base dos testes de integração: sobe a aplicação inteira com um PostgreSQL
 * de verdade num container (Testcontainers) e faz requisições HTTP simuladas
 * com o MockMvc, passando por segurança, validação, JSON e banco.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
public abstract class TesteDeIntegracao {

    protected static final String COOKIE_DE_SESSAO = "PONTOEIXO_SESSAO";

    @Autowired
    protected MockMvc mockMvc;

    /** Cria uma conta nova (e-mail único) e devolve o cookie da sessão logada. */
    protected Cookie novoUsuarioLogado() throws Exception {
        String email = "proprietario-" + UUID.randomUUID() + "@teste.com";
        mockMvc.perform(post("/api/auth/registro").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome": "Proprietário de Teste", "email": "%s", "senha": "senha-segura-123"}
                                """.formatted(email)))
                .andExpect(status().isCreated());
        return login(email, "senha-segura-123");
    }

    protected Cookie login(String email, String senha) throws Exception {
        MvcResult resultado = mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "%s", "senha": "%s"}
                                """.formatted(email, senha)))
                .andExpect(status().isOk())
                .andReturn();
        return resultado.getResponse().getCookie(COOKIE_DE_SESSAO);
    }

    /**
     * Manda o token CSRF do jeito que o frontend manda: o mesmo valor no cookie
     * XSRF-TOKEN e no cabeçalho X-XSRF-TOKEN (padrão "double submit cookie").
     * <p>
     * Não usamos o {@code csrf()} do spring-security-test porque ele troca o
     * repositório de tokens da aplicação durante o teste, e aí o teste deixaria
     * de verificar a configuração real.
     */
    protected static RequestPostProcessor csrf() {
        return requisicao -> {
            String token = UUID.randomUUID().toString();
            Cookie[] atuais = requisicao.getCookies() == null ? new Cookie[0] : requisicao.getCookies();
            Cookie[] cookies = Arrays.copyOf(atuais, atuais.length + 1);
            cookies[atuais.length] = new Cookie("XSRF-TOKEN", token);
            requisicao.setCookies(cookies);
            requisicao.addHeader("X-XSRF-TOKEN", token);
            return requisicao;
        };
    }

    /** Requisição JSON autenticada com a sessão e com token CSRF. */
    protected static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder requisicao, Cookie sessao,
                                                        String corpo) {
        return requisicao.cookie(sessao).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    protected static long id(MvcResult resultado) throws Exception {
        return ((Number) JsonPath.read(resultado.getResponse().getContentAsString(), "$.id")).longValue();
    }

    protected static String imovelJson(String apelido) {
        return """
                {
                  "apelido": "%s",
                  "tipo": "APARTAMENTO",
                  "endereco": {
                    "logradouro": "Rua das Flores", "numero": "120", "complemento": "Apto 3",
                    "bairro": "Centro", "cidade": "Campinas", "uf": "sp", "cep": "13010-100"
                  },
                  "valorAluguel": 1500.00
                }
                """.formatted(apelido);
    }

    protected static String inquilinoJson(String nome, String cpf, Long imovelId) {
        return """
                {"nome": "%s", "cpf": "%s", "email": "inquilino@teste.com", "telefone": "(19) 99999-0000",
                 "imovelId": %s}
                """.formatted(nome, cpf, imovelId);
    }
}

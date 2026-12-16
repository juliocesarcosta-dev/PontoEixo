package pontoeixo.backend.imovel;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pontoeixo.backend.TesteDeIntegracao;

/** O fluxo completo de imóveis e inquilinos pela API, com banco de verdade. */
class ImoveisEInquilinosIntegracaoTest extends TesteDeIntegracao {

    private Cookie sessao;

    @BeforeEach
    void logar() throws Exception {
        sessao = novoUsuarioLogado();
    }

    @Test
    void cicloDeVidaDoImovelConformeOsInquilinosEntramESaem() throws Exception {
        long imovel = id(mockMvc.perform(json(post("/api/imoveis"), sessao, imovelJson("Apto Centro")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("VAGO"))
                .andExpect(jsonPath("$.endereco.uf").value("SP"))
                .andExpect(jsonPath("$.endereco.cep").value("13010-100"))
                .andReturn());

        long inquilino = id(mockMvc.perform(json(post("/api/inquilinos"), sessao,
                        inquilinoJson("Carlos Lima", "529.982.247-25", imovel)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imovel.apelido").value("Apto Centro"))
                .andExpect(jsonPath("$.dataEntrada").isNotEmpty())
                .andReturn());

        mockMvc.perform(get("/api/imoveis/{id}", imovel).cookie(sessao))
                .andExpect(jsonPath("$.status").value("ALUGADO"));
        mockMvc.perform(get("/api/inquilinos").param("imovelId", String.valueOf(imovel)).cookie(sessao))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nome").value("Carlos Lima"));

        // Alugado: não entra em manutenção e não pode ser removido.
        mockMvc.perform(json(patch("/api/imoveis/{id}/status", imovel), sessao, """
                        {"status": "EM_MANUTENCAO"}"""))
                .andExpect(status().isUnprocessableContent());
        mockMvc.perform(delete("/api/imoveis/{id}", imovel).cookie(sessao)
                        .with(csrf()))
                .andExpect(status().isUnprocessableContent());

        // O inquilino sai: o imóvel volta a ficar vago.
        mockMvc.perform(json(post("/api/inquilinos/{id}/saida", inquilino), sessao, ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imovel").doesNotExist());
        mockMvc.perform(get("/api/imoveis/{id}", imovel).cookie(sessao))
                .andExpect(jsonPath("$.status").value("VAGO"));

        // Em manutenção não recebe inquilino.
        mockMvc.perform(json(patch("/api/imoveis/{id}/status", imovel), sessao, """
                        {"status": "EM_MANUTENCAO"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EM_MANUTENCAO"));
        mockMvc.perform(json(put("/api/inquilinos/{id}", inquilino), sessao,
                        inquilinoJson("Carlos Lima", "529.982.247-25", imovel)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value(
                        "O imóvel \"Apto Centro\" está em manutenção e não pode receber inquilinos"));

        mockMvc.perform(get("/api/imoveis/resumo").cookie(sessao))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.emManutencao").value(1));
    }

    @Test
    void mudarOInquilinoDeImovelAtualizaOsDois() throws Exception {
        long origem = id(mockMvc.perform(json(post("/api/imoveis"), sessao, imovelJson("Origem"))).andReturn());
        long destino = id(mockMvc.perform(json(post("/api/imoveis"), sessao, imovelJson("Destino"))).andReturn());
        long inquilino = id(mockMvc.perform(json(post("/api/inquilinos"), sessao,
                inquilinoJson("Paula", "111.444.777-35", origem))).andReturn());

        mockMvc.perform(json(put("/api/inquilinos/{id}", inquilino), sessao,
                        inquilinoJson("Paula", "111.444.777-35", destino)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imovel.apelido").value("Destino"));

        mockMvc.perform(get("/api/imoveis").param("status", "ALUGADO").cookie(sessao))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].apelido").value("Destino"));
        mockMvc.perform(get("/api/imoveis/{id}", origem).cookie(sessao))
                .andExpect(jsonPath("$.status").value("VAGO"));
    }

    @Test
    void umProprietarioNaoVeOsDadosDoOutro() throws Exception {
        long imovel = id(mockMvc.perform(json(post("/api/imoveis"), sessao, imovelJson("Meu imóvel"))).andReturn());
        Cookie outro = novoUsuarioLogado();

        mockMvc.perform(get("/api/imoveis/{id}", imovel).cookie(outro))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/imoveis").cookie(outro))
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(json(post("/api/inquilinos"), outro, inquilinoJson("Intruso", "123.456.789-09", imovel)))
                .andExpect(status().isNotFound());
    }

    @Test
    void guardaEApagaALocalizacaoNoMapa() throws Exception {
        String comLocalizacao = imovelJson("Casa com mapa").replace("\"valorAluguel\": 1500.00",
                "\"valorAluguel\": 1500.00, \"localizacao\": {\"latitude\": -22.9056, \"longitude\": -47.0608}");
        long id = id(mockMvc.perform(json(post("/api/imoveis"), sessao, comLocalizacao))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.localizacao.latitude").value(-22.9056))
                .andExpect(jsonPath("$.localizacao.longitude").value(-47.0608))
                .andReturn());

        mockMvc.perform(json(put("/api/imoveis/" + id), sessao, imovelJson("Casa com mapa")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.localizacao").isEmpty());
    }

    @Test
    void validaOsCampos() throws Exception {
        mockMvc.perform(json(post("/api/imoveis"), sessao, """
                        {"apelido": "", "tipo": "CASA",
                         "endereco": {"logradouro": "Rua", "numero": "1", "bairro": "B", "cidade": "C",
                                      "uf": "SPP", "cep": "123"},
                         "valorAluguel": -10, "localizacao": {"latitude": 120, "longitude": null}}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros['localizacao.latitude']").exists())
                .andExpect(jsonPath("$.erros['localizacao.longitude']").exists())
                .andExpect(jsonPath("$.erros.apelido").exists())
                .andExpect(jsonPath("$.erros['endereco.uf']").exists())
                .andExpect(jsonPath("$.erros['endereco.cep']").exists())
                .andExpect(jsonPath("$.erros.valorAluguel").exists());

        mockMvc.perform(json(post("/api/inquilinos"), sessao, inquilinoJson("Fulano", "111.111.111-11", null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erros.cpf").value("CPF inválido"));
    }

    @Test
    void naoAceitaDoisInquilinosComOMesmoCpf() throws Exception {
        mockMvc.perform(json(post("/api/inquilinos"), sessao, inquilinoJson("Primeiro", "935.411.347-80", null)))
                .andExpect(status().isCreated());
        mockMvc.perform(json(post("/api/inquilinos"), sessao, inquilinoJson("Segundo", "93541134780", null)))
                .andExpect(status().isConflict());
    }

    @Test
    void imovelInexistenteDa404ComProblemDetail() throws Exception {
        mockMvc.perform(get("/api/imoveis/999999").cookie(sessao))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Recurso não encontrado"))
                .andExpect(jsonPath("$.detail").value("Imóvel 999999 não encontrado"));
    }
}

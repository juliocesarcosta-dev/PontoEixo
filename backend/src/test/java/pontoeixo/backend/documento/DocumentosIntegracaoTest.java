package pontoeixo.backend.documento;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import pontoeixo.backend.TesteDeIntegracao;
import pontoeixo.backend.drive.ArquivoDrive;
import pontoeixo.backend.drive.DriveService;

/**
 * Documentos pela API. O {@link DriveService} é trocado por um dublê, porque
 * o Google não é acessado nos testes; a integração em si é testada em
 * {@code DriveServiceTest} e nos testes dos clientes HTTP.
 */
class DocumentosIntegracaoTest extends TesteDeIntegracao {

    @MockitoBean
    private DriveService driveService;

    private Cookie sessao;

    @BeforeEach
    void preparar() throws Exception {
        sessao = novoUsuarioLogado();
        when(driveService.enviar(anyLong(), anyString(), anyString(), any()))
                .thenReturn(new ArquivoDrive("id-no-drive", "arquivo", "https://drive.google.com/file/d/id-no-drive"));
    }

    @Test
    void enviaContratoERegistraNoHistoricoDoInquilino() throws Exception {
        long inquilino = id(mockMvc.perform(json(post("/api/inquilinos"), sessao,
                inquilinoJson("Rita", "390.533.447-05", null))).andReturn());
        MockMultipartFile pdf = new MockMultipartFile("arquivo", "contrato.pdf", "application/pdf",
                "%PDF-1.7 conteúdo".getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/inquilinos/{id}/contratos", inquilino).file(pdf).cookie(sessao).with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("CONTRATO"))
                .andExpect(jsonPath("$.nomeArquivo").value("Contrato - Rita - contrato.pdf"))
                .andExpect(jsonPath("$.driveLink").value("https://drive.google.com/file/d/id-no-drive"));

        mockMvc.perform(get("/api/documentos").param("inquilinoId", String.valueOf(inquilino)).cookie(sessao))
                .andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(get("/api/documentos").param("tipo", "BACKUP").cookie(sessao))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void contratoDeInquilinoInexistenteDa404() throws Exception {
        MockMultipartFile pdf = new MockMultipartFile("arquivo", "c.pdf", "application/pdf", new byte[] {1});
        mockMvc.perform(multipart("/api/inquilinos/999999/contratos").file(pdf).cookie(sessao).with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    void baixaORelatorioEmCsv() throws Exception {
        mockMvc.perform(json(post("/api/imoveis"), sessao, imovelJson("Sala comercial"))).andExpect(status().isCreated());

        String csv = mockMvc.perform(get("/api/relatorios/imoveis").cookie(sessao))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "text/csv;charset=UTF-8"))
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.startsWith("attachment; filename=")))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        assertThat(csv).contains("Sala comercial").contains("VAGO");
    }

    @Test
    void geraBackupERelatorioNoDrive() throws Exception {
        mockMvc.perform(post("/api/backups").cookie(sessao).with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("BACKUP"));
        mockMvc.perform(post("/api/relatorios/imoveis/drive").cookie(sessao).with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("RELATORIO"));

        mockMvc.perform(get("/api/documentos").cookie(sessao))
                .andExpect(jsonPath("$.length()").value(2));
    }
}

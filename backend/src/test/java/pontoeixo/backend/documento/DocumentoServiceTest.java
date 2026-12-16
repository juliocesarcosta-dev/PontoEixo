package pontoeixo.backend.documento;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;
import pontoeixo.backend.drive.ArquivoDrive;
import pontoeixo.backend.drive.DriveService;
import pontoeixo.backend.imovel.ImovelService;
import pontoeixo.backend.inquilino.InquilinoResponse;
import pontoeixo.backend.inquilino.InquilinoService;
import tools.jackson.databind.json.JsonMapper;

class DocumentoServiceTest {

    private static final Long DONO = 1L;

    private DocumentoRepository repositorio;
    private DriveService driveService;
    private InquilinoService inquilinoService;
    private DocumentoService servico;

    @BeforeEach
    void preparar() {
        repositorio = mock(DocumentoRepository.class);
        driveService = mock(DriveService.class);
        ImovelService imovelService = mock(ImovelService.class);
        inquilinoService = mock(InquilinoService.class);
        Clock relogio = Clock.fixed(Instant.parse("2026-03-10T15:30:00Z"), ZoneId.of("America/Sao_Paulo"));
        servico = new DocumentoService(repositorio, driveService, imovelService, inquilinoService,
                new RelatorioImoveisCsv(), JsonMapper.builder().build(), relogio);

        when(repositorio.saveAndFlush(any(Documento.class))).thenAnswer(chamada -> chamada.getArgument(0));
        when(driveService.enviar(anyLong(), anyString(), anyString(), any()))
                .thenReturn(new ArquivoDrive("drive-123", "arquivo", "https://drive.google.com/file/d/drive-123"));
        when(inquilinoService.buscar(DONO, 7L)).thenReturn(new InquilinoResponse(7L, "Carla Dias",
                "529.982.247-25", null, null, null, null, null, null, null));
    }

    @Test
    void enviaOContratoComONomeDoInquilino() {
        MockMultipartFile pdf = new MockMultipartFile("arquivo", "C:\\Users\\eu\\contrato assinado.pdf",
                "application/pdf", "%PDF-1.7".getBytes(StandardCharsets.UTF_8));

        DocumentoResponse documento = servico.enviarContrato(DONO, 7L, pdf);

        verify(driveService).enviar(eq(DONO), eq("Contrato - Carla Dias - contrato assinado.pdf"),
                eq("application/pdf"), any());
        assertThat(documento.tipo()).isEqualTo(TipoDocumento.CONTRATO);
        assertThat(documento.inquilinoId()).isEqualTo(7L);
        assertThat(documento.tamanhoBytes()).isEqualTo(8);
        assertThat(documento.driveLink()).isEqualTo("https://drive.google.com/file/d/drive-123");
    }

    @Test
    void recusaFormatoDeContratoNaoAceito() {
        MockMultipartFile exe = new MockMultipartFile("arquivo", "virus.exe", "application/x-msdownload",
                new byte[] {1, 2, 3});

        assertThatThrownBy(() -> servico.enviarContrato(DONO, 7L, exe))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessageContaining("Formato não aceito");
        verify(driveService, never()).enviar(anyLong(), anyString(), anyString(), any());
    }

    @Test
    void recusaContratoVazio() {
        MockMultipartFile vazio = new MockMultipartFile("arquivo", "vazio.pdf", "application/pdf", new byte[0]);
        assertThatThrownBy(() -> servico.enviarContrato(DONO, 7L, vazio)).isInstanceOf(RegraDeNegocioException.class);
    }

    @Test
    void backupEmJsonVaiParaODriveComDataNoNome() {
        when(repositorio.findByProprietarioIdOrderByCriadoEmDesc(DONO)).thenReturn(List.of());

        DocumentoResponse backup = servico.gerarBackup(DONO);

        ArgumentCaptor<byte[]> conteudo = ArgumentCaptor.forClass(byte[].class);
        verify(driveService).enviar(eq(DONO), eq("Backup PontoEixo - 2026-03-10_12-30.json"),
                eq("application/json"), conteudo.capture());
        String json = new String(conteudo.getValue(), StandardCharsets.UTF_8);
        assertThat(json).contains("\"versao\" : 1", "\"imoveis\"", "\"inquilinos\"", "\"documentos\"");
        assertThat(backup.tipo()).isEqualTo(TipoDocumento.BACKUP);
    }

    @Test
    void relatorioNoDriveEhUmCsv() {
        DocumentoResponse relatorio = servico.salvarRelatorioNoDrive(DONO);

        verify(driveService).enviar(eq(DONO), eq("Relatório de imóveis - 2026-03-10_12-30.csv"), eq("text/csv"),
                any());
        assertThat(relatorio.tipo()).isEqualTo(TipoDocumento.RELATORIO);
    }
}

package pontoeixo.backend.documento;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;
import pontoeixo.backend.drive.ArquivoDrive;
import pontoeixo.backend.drive.DriveService;
import pontoeixo.backend.imovel.ImovelResponse;
import pontoeixo.backend.imovel.ImovelService;
import pontoeixo.backend.inquilino.InquilinoResponse;
import pontoeixo.backend.inquilino.InquilinoService;
import tools.jackson.databind.json.JsonMapper;

/** Contratos, relatórios e backups: gera o arquivo, envia ao Drive e registra. */
@Service
@Transactional(readOnly = true)
public class DocumentoService {

    /** Formatos aceitos para contratos: PDF, Word e imagens (contrato escaneado/fotografado). */
    static final Set<String> TIPOS_DE_CONTRATO = Set.of(
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "image/jpeg",
            "image/png");

    private static final DateTimeFormatter CARIMBO = DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm");

    private final DocumentoRepository documentos;
    private final DriveService driveService;
    private final ImovelService imovelService;
    private final InquilinoService inquilinoService;
    private final RelatorioImoveisCsv relatorioCsv;
    private final JsonMapper json;
    private final Clock relogio;

    DocumentoService(DocumentoRepository documentos, DriveService driveService, ImovelService imovelService,
                     InquilinoService inquilinoService, RelatorioImoveisCsv relatorioCsv, JsonMapper json,
                     Clock relogio) {
        this.documentos = documentos;
        this.driveService = driveService;
        this.imovelService = imovelService;
        this.inquilinoService = inquilinoService;
        this.relatorioCsv = relatorioCsv;
        this.json = json;
        this.relogio = relogio;
    }

    public List<DocumentoResponse> listar(Long proprietarioId, TipoDocumento tipo, Long inquilinoId) {
        List<Documento> encontrados;
        if (inquilinoId != null) {
            encontrados = documentos.findByProprietarioIdAndInquilinoIdOrderByCriadoEmDesc(proprietarioId, inquilinoId);
        } else if (tipo != null) {
            encontrados = documentos.findByProprietarioIdAndTipoOrderByCriadoEmDesc(proprietarioId, tipo);
        } else {
            encontrados = documentos.findByProprietarioIdOrderByCriadoEmDesc(proprietarioId);
        }
        return encontrados.stream()
                .filter(documento -> tipo == null || documento.getTipo() == tipo)
                .map(DocumentoResponse::de)
                .toList();
    }

    /** Envia o contrato de um inquilino ao Drive. O nome leva o inquilino, para achar fácil no Drive. */
    @Transactional
    public DocumentoResponse enviarContrato(Long proprietarioId, Long inquilinoId, MultipartFile arquivo) {
        InquilinoResponse inquilino = inquilinoService.buscar(proprietarioId, inquilinoId);
        if (arquivo.isEmpty()) {
            throw new RegraDeNegocioException("O arquivo do contrato está vazio");
        }
        String tipo = arquivo.getContentType();
        if (tipo == null || !TIPOS_DE_CONTRATO.contains(tipo)) {
            throw new RegraDeNegocioException("Formato não aceito. Envie PDF, Word (.doc/.docx), JPG ou PNG");
        }
        String nome = "Contrato - " + inquilino.nome() + " - " + nomeOriginal(arquivo);
        return enviarERegistrar(proprietarioId, TipoDocumento.CONTRATO, nome, tipo, lerBytes(arquivo), inquilinoId);
    }

    /** O relatório de imóveis em CSV, para baixar direto (sem passar pelo Drive). */
    public byte[] relatorioDeImoveis(Long proprietarioId) {
        return relatorioCsv.gerar(imovelService.listar(proprietarioId, null),
                inquilinoService.listar(proprietarioId, null));
    }

    @Transactional
    public DocumentoResponse salvarRelatorioNoDrive(Long proprietarioId) {
        String nome = "Relatório de imóveis - " + carimbo() + ".csv";
        return enviarERegistrar(proprietarioId, TipoDocumento.RELATORIO, nome, RelatorioImoveisCsv.TIPO_CONTEUDO,
                relatorioDeImoveis(proprietarioId), null);
    }

    /** Exporta todos os dados do proprietário em JSON e salva no Drive. */
    @Transactional
    public DocumentoResponse gerarBackup(Long proprietarioId) {
        List<ImovelResponse> imoveis = imovelService.listar(proprietarioId, null);
        List<InquilinoResponse> inquilinos = inquilinoService.listar(proprietarioId, null);
        Backup backup = new Backup(Backup.VERSAO_ATUAL, relogio.instant(), imoveis, inquilinos,
                listar(proprietarioId, null, null));
        byte[] conteudo = json.writerWithDefaultPrettyPrinter().writeValueAsBytes(backup);
        String nome = "Backup PontoEixo - " + carimbo() + ".json";
        return enviarERegistrar(proprietarioId, TipoDocumento.BACKUP, nome, "application/json", conteudo, null);
    }

    private DocumentoResponse enviarERegistrar(Long proprietarioId, TipoDocumento tipo, String nome,
                                               String tipoConteudo, byte[] conteudo, Long inquilinoId) {
        ArquivoDrive arquivo = driveService.enviar(proprietarioId, nome, tipoConteudo, conteudo);
        Documento documento = documentos.saveAndFlush(new Documento(proprietarioId, tipo, nome, tipoConteudo,
                conteudo.length, arquivo.id(), arquivo.link(), inquilinoId));
        return DocumentoResponse.de(documento);
    }

    private String carimbo() {
        return LocalDateTime.now(relogio).format(CARIMBO);
    }

    /** Usa só o nome do arquivo, sem pastas, para não carregar caminhos do computador do usuário. */
    private static String nomeOriginal(MultipartFile arquivo) {
        String nome = arquivo.getOriginalFilename();
        if (nome == null || nome.isBlank()) {
            return "contrato";
        }
        String semPastas = nome.replace('\\', '/');
        return semPastas.substring(semPastas.lastIndexOf('/') + 1);
    }

    private static byte[] lerBytes(MultipartFile arquivo) {
        try {
            return arquivo.getBytes();
        } catch (IOException erro) {
            throw new UncheckedIOException("Não foi possível ler o arquivo enviado", erro);
        }
    }
}

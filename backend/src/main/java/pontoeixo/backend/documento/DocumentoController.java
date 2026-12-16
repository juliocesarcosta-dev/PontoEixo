package pontoeixo.backend.documento;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import pontoeixo.backend.usuario.UsuarioAutenticado;

@Tag(name = "Documentos")
@RestController
class DocumentoController {

    private final DocumentoService documentoService;

    DocumentoController(DocumentoService documentoService) {
        this.documentoService = documentoService;
    }

    @Operation(summary = "Lista os documentos, com filtros opcionais por tipo ou inquilino")
    @GetMapping("/api/documentos")
    List<DocumentoResponse> listar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                   @RequestParam(required = false) TipoDocumento tipo,
                                   @RequestParam(required = false) Long inquilinoId) {
        return documentoService.listar(usuario.getId(), tipo, inquilinoId);
    }

    @Operation(summary = "Envia o contrato do inquilino ao Google Drive (PDF, Word, JPG ou PNG, até 10 MB)")
    @PostMapping(value = "/api/inquilinos/{inquilinoId}/contratos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    DocumentoResponse enviarContrato(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                     @PathVariable Long inquilinoId,
                                     @RequestParam("arquivo") MultipartFile arquivo) {
        return documentoService.enviarContrato(usuario.getId(), inquilinoId, arquivo);
    }

    @Operation(summary = "Baixa o relatório de imóveis em CSV")
    @GetMapping(value = "/api/relatorios/imoveis", produces = "text/csv")
    ResponseEntity<byte[]> baixarRelatorio(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        ContentDisposition anexo = ContentDisposition.attachment()
                .filename("relatorio-imoveis-" + LocalDate.now() + ".csv", StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, anexo.toString())
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(documentoService.relatorioDeImoveis(usuario.getId()));
    }

    @Operation(summary = "Gera o relatório de imóveis e salva no Google Drive")
    @PostMapping("/api/relatorios/imoveis/drive")
    @ResponseStatus(HttpStatus.CREATED)
    DocumentoResponse salvarRelatorioNoDrive(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return documentoService.salvarRelatorioNoDrive(usuario.getId());
    }

    @Operation(summary = "Gera um backup (JSON) de todos os dados e salva no Google Drive")
    @PostMapping("/api/backups")
    @ResponseStatus(HttpStatus.CREATED)
    DocumentoResponse gerarBackup(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return documentoService.gerarBackup(usuario.getId());
    }
}

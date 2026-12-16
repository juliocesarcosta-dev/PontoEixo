package pontoeixo.backend.documento;

import java.time.Instant;

public record DocumentoResponse(
        Long id,
        TipoDocumento tipo,
        String nomeArquivo,
        String tipoConteudo,
        long tamanhoBytes,
        String driveLink,
        Long inquilinoId,
        Instant criadoEm) {

    static DocumentoResponse de(Documento documento) {
        return new DocumentoResponse(documento.getId(), documento.getTipo(), documento.getNomeArquivo(),
                documento.getTipoConteudo(), documento.getTamanhoBytes(), documento.getDriveLink(),
                documento.getInquilinoId(), documento.getCriadoEm());
    }
}

package pontoeixo.backend.documento;

import java.time.Instant;
import java.util.List;

import pontoeixo.backend.imovel.ImovelResponse;
import pontoeixo.backend.inquilino.InquilinoResponse;

/**
 * Formato do arquivo de backup (JSON). O campo {@code versao} existe para uma
 * futura rotina de restauração saber ler backups antigos.
 */
record Backup(
        int versao,
        Instant geradoEm,
        List<ImovelResponse> imoveis,
        List<InquilinoResponse> inquilinos,
        List<DocumentoResponse> documentos) {

    static final int VERSAO_ATUAL = 1;
}

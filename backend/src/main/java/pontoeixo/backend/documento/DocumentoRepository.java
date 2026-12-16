package pontoeixo.backend.documento;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface DocumentoRepository extends JpaRepository<Documento, Long> {

    List<Documento> findByProprietarioIdOrderByCriadoEmDesc(Long proprietarioId);

    List<Documento> findByProprietarioIdAndTipoOrderByCriadoEmDesc(Long proprietarioId, TipoDocumento tipo);

    List<Documento> findByProprietarioIdAndInquilinoIdOrderByCriadoEmDesc(Long proprietarioId, Long inquilinoId);
}

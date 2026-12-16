package pontoeixo.backend.inquilino;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

interface InquilinoRepository extends JpaRepository<Inquilino, Long> {

    List<Inquilino> findByProprietarioIdOrderByNomeAsc(Long proprietarioId);

    List<Inquilino> findByProprietarioIdAndImovelIdOrderByNomeAsc(Long proprietarioId, Long imovelId);

    Optional<Inquilino> findByIdAndProprietarioId(Long id, Long proprietarioId);

    boolean existsByProprietarioIdAndCpf(Long proprietarioId, String cpf);

    boolean existsByProprietarioIdAndCpfAndIdNot(Long proprietarioId, String cpf, Long id);

    long countByProprietarioIdAndImovelId(Long proprietarioId, Long imovelId);
}

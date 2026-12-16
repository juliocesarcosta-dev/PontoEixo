package pontoeixo.backend.drive;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

interface ConexaoDriveRepository extends JpaRepository<ConexaoDrive, Long> {

    Optional<ConexaoDrive> findByUsuarioId(Long usuarioId);

    void deleteByUsuarioId(Long usuarioId);
}

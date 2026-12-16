package pontoeixo.backend.imovel;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Toda consulta recebe o id do proprietário, para um usuário nunca ver imóveis de outro. */
interface ImovelRepository extends JpaRepository<Imovel, Long> {

    List<Imovel> findByProprietarioIdOrderByApelidoAsc(Long proprietarioId);

    List<Imovel> findByProprietarioIdAndStatusOrderByApelidoAsc(Long proprietarioId, StatusImovel status);

    List<Imovel> findByProprietarioIdAndIdIn(Long proprietarioId, Collection<Long> ids);

    Optional<Imovel> findByIdAndProprietarioId(Long id, Long proprietarioId);

    @Query("""
            select i.status as status, count(i) as total
            from Imovel i
            where i.proprietarioId = :proprietarioId
            group by i.status""")
    List<ContagemPorStatus> contarPorStatus(Long proprietarioId);

    interface ContagemPorStatus {
        StatusImovel getStatus();

        long getTotal();
    }
}

package pontoeixo.backend.imovel;

import java.util.Collection;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pontoeixo.backend.compartilhado.RecursoNaoEncontradoException;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

/** Casos de uso de imóveis. Todo método recebe o id do proprietário logado. */
@Service
@Transactional(readOnly = true)
public class ImovelService {

    private final ImovelRepository imoveis;

    ImovelService(ImovelRepository imoveis) {
        this.imoveis = imoveis;
    }

    public List<ImovelResponse> listar(Long proprietarioId, StatusImovel status) {
        List<Imovel> encontrados = status == null
                ? imoveis.findByProprietarioIdOrderByApelidoAsc(proprietarioId)
                : imoveis.findByProprietarioIdAndStatusOrderByApelidoAsc(proprietarioId, status);
        return encontrados.stream().map(ImovelResponse::de).toList();
    }

    public ImovelResponse buscar(Long proprietarioId, Long id) {
        return ImovelResponse.de(carregar(proprietarioId, id));
    }

    /** Apelido de cada imóvel, por id. Ids de outros proprietários são ignorados. */
    public Map<Long, String> apelidos(Long proprietarioId, Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return imoveis.findByProprietarioIdAndIdIn(proprietarioId, ids).stream()
                .collect(Collectors.toMap(Imovel::getId, Imovel::getApelido));
    }

    public ResumoImoveis resumo(Long proprietarioId) {
        Map<StatusImovel, Long> porStatus = new EnumMap<>(StatusImovel.class);
        imoveis.contarPorStatus(proprietarioId)
                .forEach(contagem -> porStatus.put(contagem.getStatus(), contagem.getTotal()));
        long vagos = porStatus.getOrDefault(StatusImovel.VAGO, 0L);
        long alugados = porStatus.getOrDefault(StatusImovel.ALUGADO, 0L);
        long emManutencao = porStatus.getOrDefault(StatusImovel.EM_MANUTENCAO, 0L);
        return new ResumoImoveis(vagos + alugados + emManutencao, vagos, alugados, emManutencao);
    }

    @Transactional
    public ImovelResponse criar(Long proprietarioId, ImovelRequest dados) {
        Imovel imovel = new Imovel(proprietarioId, dados.apelido().trim(), dados.tipo(),
                dados.endereco().paraEntidade(), dados.valorAluguel(), dados.observacoes());
        imovel.localizarEm(dados.localizacao());
        return ImovelResponse.de(imoveis.saveAndFlush(imovel));
    }

    @Transactional
    public ImovelResponse atualizar(Long proprietarioId, Long id, ImovelRequest dados) {
        Imovel imovel = carregar(proprietarioId, id);
        imovel.atualizarDados(dados.apelido().trim(), dados.tipo(), dados.endereco().paraEntidade(),
                dados.valorAluguel(), dados.observacoes());
        imovel.localizarEm(dados.localizacao());
        return ImovelResponse.de(imoveis.saveAndFlush(imovel));
    }

    @Transactional
    public void remover(Long proprietarioId, Long id) {
        Imovel imovel = carregar(proprietarioId, id);
        if (imovel.getStatus() == StatusImovel.ALUGADO) {
            throw new RegraDeNegocioException(
                    "Não é possível remover um imóvel alugado. Desvincule os inquilinos antes");
        }
        imoveis.delete(imovel);
    }

    /**
     * Muda o status à mão. Só existe para colocar ou tirar da manutenção:
     * ALUGADO e VAGO dependem dos inquilinos vinculados.
     */
    @Transactional
    public ImovelResponse alterarStatus(Long proprietarioId, Long id, StatusImovel novoStatus) {
        Imovel imovel = carregar(proprietarioId, id);
        switch (novoStatus) {
            case EM_MANUTENCAO -> imovel.colocarEmManutencao();
            case VAGO -> {
                if (imovel.getStatus() == StatusImovel.ALUGADO) {
                    throw new RegraDeNegocioException(
                            "O imóvel tem inquilinos. Ele fica vago quando o último inquilino sai");
                }
                imovel.liberarDaManutencao();
            }
            case ALUGADO -> throw new RegraDeNegocioException(
                    "O imóvel fica alugado ao vincular um inquilino a ele");
        }
        return ImovelResponse.de(imoveis.saveAndFlush(imovel));
    }

    /** Chamado pelo módulo de inquilinos quando alguém passa a morar no imóvel. */
    @Transactional
    public void registrarEntrada(Long proprietarioId, Long imovelId) {
        carregar(proprietarioId, imovelId).ocupar();
    }

    /** Chamado pelo módulo de inquilinos quando o último inquilino sai do imóvel. */
    @Transactional
    public void registrarSaida(Long proprietarioId, Long imovelId) {
        carregar(proprietarioId, imovelId).desocupar();
    }

    private Imovel carregar(Long proprietarioId, Long id) {
        return imoveis.findByIdAndProprietarioId(id, proprietarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Imóvel", id));
    }
}

package pontoeixo.backend.inquilino;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pontoeixo.backend.compartilhado.ConflitoException;
import pontoeixo.backend.compartilhado.RecursoNaoEncontradoException;
import pontoeixo.backend.imovel.ImovelService;

/**
 * Casos de uso de inquilinos. Toda entrada e saída de imóvel passa pelo
 * {@link ImovelService}, que mantém o status do imóvel em dia.
 */
@Service
@Transactional(readOnly = true)
public class InquilinoService {

    private final InquilinoRepository inquilinos;
    private final ImovelService imovelService;
    private final Clock relogio;

    InquilinoService(InquilinoRepository inquilinos, ImovelService imovelService, Clock relogio) {
        this.inquilinos = inquilinos;
        this.imovelService = imovelService;
        this.relogio = relogio;
    }

    public List<InquilinoResponse> listar(Long proprietarioId, Long imovelId) {
        List<Inquilino> encontrados = imovelId == null
                ? inquilinos.findByProprietarioIdOrderByNomeAsc(proprietarioId)
                : inquilinos.findByProprietarioIdAndImovelIdOrderByNomeAsc(proprietarioId, imovelId);
        return paraResposta(proprietarioId, encontrados);
    }

    public InquilinoResponse buscar(Long proprietarioId, Long id) {
        return paraResposta(proprietarioId, carregar(proprietarioId, id));
    }

    @Transactional
    public InquilinoResponse criar(Long proprietarioId, InquilinoRequest dados) {
        String cpf = somenteDigitos(dados.cpf());
        if (inquilinos.existsByProprietarioIdAndCpf(proprietarioId, cpf)) {
            throw new ConflitoException("Já existe um inquilino com este CPF");
        }
        Inquilino inquilino = new Inquilino(proprietarioId, dados.nome().trim(), cpf,
                vazioParaNulo(dados.email()), vazioParaNulo(dados.telefone()), dados.observacoes());
        if (dados.imovelId() != null) {
            imovelService.registrarEntrada(proprietarioId, dados.imovelId());
            inquilino.morarEm(dados.imovelId(), dataDeEntrada(dados));
        }
        return paraResposta(proprietarioId, inquilinos.saveAndFlush(inquilino));
    }

    /**
     * Edita o inquilino. Se o imóvel mudar, ele entra no novo e, se era o
     * último morador do antigo, o antigo volta a ficar vago.
     */
    @Transactional
    public InquilinoResponse atualizar(Long proprietarioId, Long id, InquilinoRequest dados) {
        Inquilino inquilino = carregar(proprietarioId, id);
        String cpf = somenteDigitos(dados.cpf());
        if (inquilinos.existsByProprietarioIdAndCpfAndIdNot(proprietarioId, cpf, id)) {
            throw new ConflitoException("Já existe um inquilino com este CPF");
        }
        inquilino.atualizarDados(dados.nome().trim(), cpf, vazioParaNulo(dados.email()),
                vazioParaNulo(dados.telefone()), dados.observacoes());

        Long imovelAnterior = inquilino.getImovelId();
        Long imovelNovo = dados.imovelId();
        if (Objects.equals(imovelAnterior, imovelNovo)) {
            if (imovelNovo != null && dados.dataEntrada() != null) {
                inquilino.morarEm(imovelNovo, dados.dataEntrada());
            }
        } else if (imovelNovo == null) {
            inquilino.sairDoImovel();
        } else {
            imovelService.registrarEntrada(proprietarioId, imovelNovo);
            inquilino.morarEm(imovelNovo, dataDeEntrada(dados));
        }
        inquilinos.saveAndFlush(inquilino);

        if (imovelAnterior != null && !imovelAnterior.equals(imovelNovo)) {
            liberarImovelSeFicouVazio(proprietarioId, imovelAnterior);
        }
        return paraResposta(proprietarioId, inquilino);
    }

    /** O inquilino sai do imóvel onde mora, mas continua cadastrado. */
    @Transactional
    public InquilinoResponse registrarSaida(Long proprietarioId, Long id) {
        Inquilino inquilino = carregar(proprietarioId, id);
        Long imovelAnterior = inquilino.getImovelId();
        if (imovelAnterior != null) {
            inquilino.sairDoImovel();
            inquilinos.saveAndFlush(inquilino);
            liberarImovelSeFicouVazio(proprietarioId, imovelAnterior);
        }
        return paraResposta(proprietarioId, inquilino);
    }

    @Transactional
    public void remover(Long proprietarioId, Long id) {
        Inquilino inquilino = carregar(proprietarioId, id);
        Long imovelAnterior = inquilino.getImovelId();
        inquilinos.delete(inquilino);
        inquilinos.flush();
        if (imovelAnterior != null) {
            liberarImovelSeFicouVazio(proprietarioId, imovelAnterior);
        }
    }

    private void liberarImovelSeFicouVazio(Long proprietarioId, Long imovelId) {
        if (inquilinos.countByProprietarioIdAndImovelId(proprietarioId, imovelId) == 0) {
            imovelService.registrarSaida(proprietarioId, imovelId);
        }
    }

    private LocalDate dataDeEntrada(InquilinoRequest dados) {
        return dados.dataEntrada() != null ? dados.dataEntrada() : LocalDate.now(relogio);
    }

    private Inquilino carregar(Long proprietarioId, Long id) {
        return inquilinos.findByIdAndProprietarioId(id, proprietarioId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Inquilino", id));
    }

    private InquilinoResponse paraResposta(Long proprietarioId, Inquilino inquilino) {
        return paraResposta(proprietarioId, List.of(inquilino)).get(0);
    }

    /** Busca os apelidos de todos os imóveis numa consulta só, em vez de uma por inquilino. */
    private List<InquilinoResponse> paraResposta(Long proprietarioId, List<Inquilino> lista) {
        Set<Long> idsDosImoveis = lista.stream()
                .map(Inquilino::getImovelId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, String> apelidos = imovelService.apelidos(proprietarioId, idsDosImoveis);
        return lista.stream()
                .map(inquilino -> InquilinoResponse.de(inquilino,
                        inquilino.getImovelId() == null ? null : apelidos.get(inquilino.getImovelId())))
                .toList();
    }

    private static String somenteDigitos(String texto) {
        return texto.replaceAll("\\D", "");
    }

    private static String vazioParaNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}

package pontoeixo.backend.imovel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pontoeixo.backend.compartilhado.RecursoNaoEncontradoException;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

class ImovelServiceTest {

    private static final Long DONO = 1L;

    private ImovelRepository repositorio;
    private ImovelService servico;
    private Imovel imovel;

    @BeforeEach
    void preparar() {
        repositorio = mock(ImovelRepository.class);
        servico = new ImovelService(repositorio);
        imovel = ImovelTest.novoImovel();
        when(repositorio.findByIdAndProprietarioId(10L, DONO)).thenReturn(Optional.of(imovel));
        when(repositorio.saveAndFlush(any(Imovel.class))).thenAnswer(chamada -> chamada.getArgument(0));
    }

    @Test
    void imovelDeOutroProprietarioNaoEhEncontrado() {
        when(repositorio.findByIdAndProprietarioId(10L, 2L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> servico.buscar(2L, 10L))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessage("Imóvel 10 não encontrado");
    }

    @Test
    void criaNormalizandoOEndereco() {
        ImovelRequest dados = new ImovelRequest("  Apto centro ", TipoImovel.APARTAMENTO,
                new EnderecoDto("Rua B", "5", " ", "Centro", "Campinas", "sp", "13010-100"),
                new BigDecimal("1200.00"), null, new Localizacao(-22.9056, -47.0608));

        ImovelResponse criado = servico.criar(DONO, dados);

        assertThat(criado.apelido()).isEqualTo("Apto centro");
        assertThat(criado.status()).isEqualTo(StatusImovel.VAGO);
        assertThat(criado.endereco().uf()).isEqualTo("SP");
        assertThat(criado.endereco().cep()).isEqualTo("13010-100");
        assertThat(criado.endereco().complemento()).isNull();
        assertThat(criado.localizacao()).isEqualTo(new Localizacao(-22.9056, -47.0608));
    }

    @Test
    void naoMarcaComoAlugadoAMao() {
        assertThatThrownBy(() -> servico.alterarStatus(DONO, 10L, StatusImovel.ALUGADO))
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessageContaining("vincular um inquilino");
    }

    @Test
    void naoMarcaComoVagoUmImovelComInquilinos() {
        imovel.ocupar();
        assertThatThrownBy(() -> servico.alterarStatus(DONO, 10L, StatusImovel.VAGO))
                .isInstanceOf(RegraDeNegocioException.class);
    }

    @Test
    void colocaETiraDaManutencao() {
        assertThat(servico.alterarStatus(DONO, 10L, StatusImovel.EM_MANUTENCAO).status())
                .isEqualTo(StatusImovel.EM_MANUTENCAO);
        assertThat(servico.alterarStatus(DONO, 10L, StatusImovel.VAGO).status())
                .isEqualTo(StatusImovel.VAGO);
    }

    @Test
    void naoRemoveImovelAlugado() {
        imovel.ocupar();
        assertThatThrownBy(() -> servico.remover(DONO, 10L)).isInstanceOf(RegraDeNegocioException.class);
        verify(repositorio, never()).delete(any());
    }

    @Test
    void removeImovelVago() {
        servico.remover(DONO, 10L);
        verify(repositorio).delete(imovel);
    }

    @Test
    void resumoSomaOsStatus() {
        when(repositorio.contarPorStatus(DONO)).thenReturn(List.of(
                contagem(StatusImovel.VAGO, 2), contagem(StatusImovel.ALUGADO, 5)));

        assertThat(servico.resumo(DONO)).isEqualTo(new ResumoImoveis(7, 2, 5, 0));
    }

    @Test
    void entradaESaidaDeInquilinoMudamOStatus() {
        servico.registrarEntrada(DONO, 10L);
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.ALUGADO);
        servico.registrarSaida(DONO, 10L);
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.VAGO);
    }

    private static ImovelRepository.ContagemPorStatus contagem(StatusImovel status, long total) {
        return new ImovelRepository.ContagemPorStatus() {
            @Override
            public StatusImovel getStatus() {
                return status;
            }

            @Override
            public long getTotal() {
                return total;
            }
        };
    }
}

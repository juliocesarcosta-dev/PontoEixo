package pontoeixo.backend.inquilino;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pontoeixo.backend.compartilhado.ConflitoException;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;
import pontoeixo.backend.imovel.ImovelService;

class InquilinoServiceTest {

    private static final Long DONO = 1L;
    private static final LocalDate HOJE = LocalDate.of(2026, 3, 10);
    private static final String CPF = "529.982.247-25";

    private InquilinoRepository repositorio;
    private ImovelService imovelService;
    private InquilinoService servico;

    @BeforeEach
    void preparar() {
        repositorio = mock(InquilinoRepository.class);
        imovelService = mock(ImovelService.class);
        Clock relogio = Clock.fixed(HOJE.atStartOfDay(ZoneId.systemDefault()).toInstant(), ZoneId.systemDefault());
        servico = new InquilinoService(repositorio, imovelService, relogio);
        when(repositorio.saveAndFlush(any(Inquilino.class))).thenAnswer(chamada -> chamada.getArgument(0));
        when(imovelService.apelidos(eq(DONO), anyCollection())).thenReturn(Map.of(10L, "Apto 10", 20L, "Casa 20"));
    }

    @Test
    void cadastraNoImovelComADataDeHojeEMarcaOImovelComoAlugado() {
        InquilinoResponse criado = servico.criar(DONO, pedido(10L, null));

        verify(imovelService).registrarEntrada(DONO, 10L);
        assertThat(criado.cpf()).isEqualTo("529.982.247-25");
        assertThat(criado.imovel().apelido()).isEqualTo("Apto 10");
        assertThat(criado.dataEntrada()).isEqualTo(HOJE);
    }

    @Test
    void cadastraSemImovel() {
        InquilinoResponse criado = servico.criar(DONO, pedido(null, null));

        verify(imovelService, never()).registrarEntrada(anyLong(), anyLong());
        assertThat(criado.imovel()).isNull();
        assertThat(criado.dataEntrada()).isNull();
    }

    @Test
    void recusaCpfRepetidoDoMesmoProprietario() {
        when(repositorio.existsByProprietarioIdAndCpf(DONO, "52998224725")).thenReturn(true);
        assertThatThrownBy(() -> servico.criar(DONO, pedido(null, null))).isInstanceOf(ConflitoException.class);
    }

    @Test
    void naoCadastraEmImovelEmManutencao() {
        org.mockito.Mockito.doThrow(new RegraDeNegocioException("em manutenção"))
                .when(imovelService).registrarEntrada(DONO, 10L);
        assertThatThrownBy(() -> servico.criar(DONO, pedido(10L, null))).isInstanceOf(RegraDeNegocioException.class);
        verify(repositorio, never()).saveAndFlush(any());
    }

    @Test
    void mudancaDeImovelLiberaOAntigoQuandoEleFicaVazio() {
        Inquilino inquilino = existente(10L);
        when(repositorio.countByProprietarioIdAndImovelId(DONO, 10L)).thenReturn(0L);

        InquilinoResponse atualizado = servico.atualizar(DONO, 5L, pedido(20L, null));

        verify(imovelService).registrarEntrada(DONO, 20L);
        verify(imovelService).registrarSaida(DONO, 10L);
        assertThat(atualizado.imovel().id()).isEqualTo(20L);
        assertThat(inquilino.getDataEntrada()).isEqualTo(HOJE);
    }

    @Test
    void mudancaDeImovelNaoLiberaOAntigoSeAindaTemMoradores() {
        existente(10L);
        when(repositorio.countByProprietarioIdAndImovelId(DONO, 10L)).thenReturn(1L);

        servico.atualizar(DONO, 5L, pedido(20L, null));

        verify(imovelService, never()).registrarSaida(anyLong(), anyLong());
    }

    @Test
    void editarSemTrocarDeImovelNaoMexeNoStatus() {
        existente(10L);

        servico.atualizar(DONO, 5L, pedido(10L, LocalDate.of(2025, 1, 1)));

        verify(imovelService, never()).registrarEntrada(anyLong(), anyLong());
        verify(imovelService, never()).registrarSaida(anyLong(), anyLong());
    }

    @Test
    void saidaDoUltimoMoradorDeixaOImovelVago() {
        Inquilino inquilino = existente(10L);
        when(repositorio.countByProprietarioIdAndImovelId(DONO, 10L)).thenReturn(0L);

        InquilinoResponse resposta = servico.registrarSaida(DONO, 5L);

        assertThat(resposta.imovel()).isNull();
        assertThat(inquilino.getDataEntrada()).isNull();
        verify(imovelService).registrarSaida(DONO, 10L);
    }

    @Test
    void removerOUltimoMoradorDeixaOImovelVago() {
        Inquilino inquilino = existente(10L);
        when(repositorio.countByProprietarioIdAndImovelId(DONO, 10L)).thenReturn(0L);

        servico.remover(DONO, 5L);

        verify(repositorio).delete(inquilino);
        verify(imovelService).registrarSaida(DONO, 10L);
    }

    private Inquilino existente(Long imovelId) {
        Inquilino inquilino = new Inquilino(DONO, "Carlos", "52998224725", null, null, null);
        inquilino.morarEm(imovelId, LocalDate.of(2024, 5, 1));
        when(repositorio.findByIdAndProprietarioId(5L, DONO)).thenReturn(Optional.of(inquilino));
        return inquilino;
    }

    private static InquilinoRequest pedido(Long imovelId, LocalDate dataEntrada) {
        return new InquilinoRequest("Carlos Lima", CPF, "carlos@teste.com", "(19) 98888-7777", imovelId,
                dataEntrada, null);
    }
}

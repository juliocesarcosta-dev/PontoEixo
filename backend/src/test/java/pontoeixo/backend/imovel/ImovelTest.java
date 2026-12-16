package pontoeixo.backend.imovel;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

/** Regras de status da própria entidade, sem Spring e sem banco. */
class ImovelTest {

    static Imovel novoImovel() {
        return new Imovel(1L, "Casa da praia", TipoImovel.CASA,
                new Endereco("Rua A", "10", null, "Centro", "Santos", "SP", "11010000"),
                new BigDecimal("2000.00"), null);
    }

    @Test
    void comecaVago() {
        assertThat(novoImovel().getStatus()).isEqualTo(StatusImovel.VAGO);
    }

    @Test
    void ficaAlugadoQuandoUmInquilinoEntraEVagoQuandoSai() {
        Imovel imovel = novoImovel();
        imovel.ocupar();
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.ALUGADO);
        imovel.ocupar(); // um segundo inquilino no mesmo imóvel
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.ALUGADO);
        imovel.desocupar();
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.VAGO);
    }

    @Test
    void imovelEmManutencaoNaoRecebeInquilino() {
        Imovel imovel = novoImovel();
        imovel.colocarEmManutencao();
        assertThatThrownBy(imovel::ocupar)
                .isInstanceOf(RegraDeNegocioException.class)
                .hasMessageContaining("em manutenção");
    }

    @Test
    void imovelAlugadoNaoEntraEmManutencao() {
        Imovel imovel = novoImovel();
        imovel.ocupar();
        assertThatThrownBy(imovel::colocarEmManutencao).isInstanceOf(RegraDeNegocioException.class);
    }

    @Test
    void saiDaManutencaoVago() {
        Imovel imovel = novoImovel();
        imovel.colocarEmManutencao();
        imovel.liberarDaManutencao();
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.VAGO);
    }

    @Test
    void desocuparImovelEmManutencaoNaoMudaOStatus() {
        Imovel imovel = novoImovel();
        imovel.colocarEmManutencao();
        imovel.desocupar();
        assertThat(imovel.getStatus()).isEqualTo(StatusImovel.EM_MANUTENCAO);
    }

    @Test
    void localizacaoPodeSerMarcadaEApagada() {
        Imovel imovel = novoImovel();
        assertThat(imovel.getLocalizacao()).isNull();

        imovel.localizarEm(new Localizacao(-23.96, -46.33));
        assertThat(imovel.getLocalizacao()).isEqualTo(new Localizacao(-23.96, -46.33));

        imovel.localizarEm(null);
        assertThat(imovel.getLocalizacao()).isNull();
    }
}

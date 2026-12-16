package pontoeixo.backend.documento;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.Test;
import pontoeixo.backend.imovel.EnderecoDto;
import pontoeixo.backend.imovel.ImovelResponse;
import pontoeixo.backend.imovel.StatusImovel;
import pontoeixo.backend.imovel.TipoImovel;
import pontoeixo.backend.inquilino.InquilinoResponse;

class RelatorioImoveisCsvTest {

    private final RelatorioImoveisCsv relatorio = new RelatorioImoveisCsv();

    @Test
    void geraUmaLinhaPorImovelComOsInquilinos() {
        ImovelResponse apto = imovel(1L, "Apto; Centro", StatusImovel.ALUGADO, new BigDecimal("1500"));
        ImovelResponse casa = imovel(2L, "Casa", StatusImovel.VAGO, null);
        List<InquilinoResponse> inquilinos = List.of(inquilino("Ana", 1L), inquilino("Bruno", 1L),
                inquilino("Sem imóvel", null));

        String csv = new String(relatorio.gerar(List.of(apto, casa), inquilinos), StandardCharsets.UTF_8);
        String[] linhas = csv.split("\r\n");

        assertThat(csv).startsWith("\uFEFF");
        assertThat(linhas).hasSize(3);
        assertThat(linhas[0]).isEqualTo("\uFEFFImóvel;Tipo;Endereço;CEP;Status;Aluguel (R$);Inquilinos");
        assertThat(linhas[1]).isEqualTo(
                "\"Apto; Centro\";APARTAMENTO;Rua A, 10, Centro, Campinas/SP;13010-100;ALUGADO;1500,00;Ana, Bruno");
        assertThat(linhas[2]).endsWith(";VAGO;;");
    }

    @Test
    void escapaAspasEQuebrasDeLinha() {
        assertThat(RelatorioImoveisCsv.escapar("diz \"oi\"")).isEqualTo("\"diz \"\"oi\"\"\"");
        assertThat(RelatorioImoveisCsv.escapar("linha 1\nlinha 2")).isEqualTo("\"linha 1\nlinha 2\"");
        assertThat(RelatorioImoveisCsv.escapar(null)).isEmpty();
    }

    @Test
    void neutralizaFormulasParaOExcelNaoExecutarNada() {
        assertThat(RelatorioImoveisCsv.escapar("=HYPERLINK(\"http://mal.com\")")).startsWith("\"'=");
        assertThat(RelatorioImoveisCsv.escapar("+5511")).isEqualTo("'+5511");
        assertThat(RelatorioImoveisCsv.escapar("@soma")).isEqualTo("'@soma");
    }

    private static ImovelResponse imovel(Long id, String apelido, StatusImovel status, BigDecimal aluguel) {
        return new ImovelResponse(id, apelido, TipoImovel.APARTAMENTO,
                new EnderecoDto("Rua A", "10", null, "Centro", "Campinas", "SP", "13010-100"),
                aluguel, status, null, null, null, null);
    }

    private static InquilinoResponse inquilino(String nome, Long imovelId) {
        InquilinoResponse.ImovelResumo imovel = imovelId == null ? null : new InquilinoResponse.ImovelResumo(imovelId, "x");
        return new InquilinoResponse(null, nome, "529.982.247-25", null, null, imovel, null, null, null, null);
    }
}

package pontoeixo.backend.documento;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import pontoeixo.backend.imovel.EnderecoDto;
import pontoeixo.backend.imovel.ImovelResponse;
import pontoeixo.backend.inquilino.InquilinoResponse;

/**
 * Gera o relatório de imóveis em CSV: uma linha por imóvel, com status e
 * inquilinos. Usa ";" e começa com o BOM UTF-8, que é o formato que o Excel
 * em português abre direto, com acentos certos.
 */
@Component
class RelatorioImoveisCsv {

    static final String TIPO_CONTEUDO = "text/csv";

    private static final String BOM = "﻿";
    private static final String SEPARADOR = ";";

    byte[] gerar(List<ImovelResponse> imoveis, List<InquilinoResponse> inquilinos) {
        Map<Long, String> inquilinosPorImovel = inquilinos.stream()
                .filter(inquilino -> inquilino.imovel() != null)
                .collect(Collectors.groupingBy(inquilino -> inquilino.imovel().id(),
                        Collectors.mapping(InquilinoResponse::nome, Collectors.joining(", "))));

        StringBuilder csv = new StringBuilder(BOM);
        linha(csv, "Imóvel", "Tipo", "Endereço", "CEP", "Status", "Aluguel (R$)", "Inquilinos");
        for (ImovelResponse imovel : imoveis) {
            EnderecoDto endereco = imovel.endereco();
            linha(csv,
                    imovel.apelido(),
                    imovel.tipo().name(),
                    enderecoFormatado(endereco),
                    endereco.cep(),
                    imovel.status().name(),
                    valor(imovel.valorAluguel()),
                    inquilinosPorImovel.getOrDefault(imovel.id(), ""));
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String enderecoFormatado(EnderecoDto e) {
        String complemento = e.complemento() == null ? "" : " - " + e.complemento();
        return e.logradouro() + ", " + e.numero() + complemento + ", " + e.bairro() + ", " + e.cidade() + "/" + e.uf();
    }

    /** Valor com vírgula decimal, como o Excel em português espera. */
    private static String valor(BigDecimal valor) {
        return valor == null ? "" : valor.setScale(2).toPlainString().replace('.', ',');
    }

    private static void linha(StringBuilder csv, String... colunas) {
        for (int i = 0; i < colunas.length; i++) {
            if (i > 0) {
                csv.append(SEPARADOR);
            }
            csv.append(escapar(colunas[i]));
        }
        csv.append("\r\n");
    }

    /**
     * Põe aspas no campo quando ele tem separador, aspas ou quebra de linha.
     * Campos que começam com =, +, - ou @ ganham um apóstrofo na frente, para o
     * Excel não executar o texto como fórmula (injeção de CSV).
     */
    static String escapar(String campo) {
        if (campo == null) {
            return "";
        }
        String seguro = !campo.isEmpty() && "=+-@".indexOf(campo.charAt(0)) >= 0 ? "'" + campo : campo;
        if (seguro.contains(SEPARADOR) || seguro.contains("\"") || seguro.contains("\n") || seguro.contains("\r")) {
            return "\"" + seguro.replace("\"", "\"\"") + "\"";
        }
        return seguro;
    }
}

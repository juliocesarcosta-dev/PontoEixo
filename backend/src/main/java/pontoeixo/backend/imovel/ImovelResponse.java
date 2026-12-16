package pontoeixo.backend.imovel;

import java.math.BigDecimal;
import java.time.Instant;

public record ImovelResponse(
        Long id,
        String apelido,
        TipoImovel tipo,
        EnderecoDto endereco,
        BigDecimal valorAluguel,
        StatusImovel status,
        String observacoes,
        Localizacao localizacao,
        Instant criadoEm,
        Instant atualizadoEm) {

    static ImovelResponse de(Imovel imovel) {
        return new ImovelResponse(imovel.getId(), imovel.getApelido(), imovel.getTipo(),
                EnderecoDto.de(imovel.getEndereco()), imovel.getValorAluguel(), imovel.getStatus(),
                imovel.getObservacoes(), imovel.getLocalizacao(), imovel.getCriadoEm(), imovel.getAtualizadoEm());
    }
}

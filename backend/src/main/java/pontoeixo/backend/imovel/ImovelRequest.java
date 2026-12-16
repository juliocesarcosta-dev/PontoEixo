package pontoeixo.backend.imovel;

import java.math.BigDecimal;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Dados para criar ou editar um imóvel. O status não entra aqui: ele muda
 * pelos inquilinos ou por {@code PATCH /api/imoveis/{id}/status}.
 */
public record ImovelRequest(
        @NotBlank @Size(max = 100) String apelido,
        @NotNull TipoImovel tipo,
        @NotNull @Valid EnderecoDto endereco,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal valorAluguel,
        @Size(max = 1000) String observacoes,
        /** Opcional. O frontend obtém pelo endereço ou pelo pino no mapa. */
        @Valid Localizacao localizacao) {
}

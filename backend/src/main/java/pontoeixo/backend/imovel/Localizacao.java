package pontoeixo.backend.imovel;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

/**
 * Posição do imóvel no mapa (graus decimais, WGS 84). Ou vêm as duas
 * coordenadas, ou o objeto inteiro fica nulo.
 */
public record Localizacao(
        @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {
}

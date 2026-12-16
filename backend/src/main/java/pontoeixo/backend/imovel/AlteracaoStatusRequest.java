package pontoeixo.backend.imovel;

import jakarta.validation.constraints.NotNull;

record AlteracaoStatusRequest(@NotNull StatusImovel status) {
}

package pontoeixo.backend.imovel;

/** Quantos imóveis o proprietário tem em cada status. */
public record ResumoImoveis(long total, long vagos, long alugados, long emManutencao) {
}

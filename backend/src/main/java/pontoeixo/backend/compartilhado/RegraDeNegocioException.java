package pontoeixo.backend.compartilhado;

/** Lançada quando uma operação viola uma regra de negócio. Vira HTTP 422. */
public class RegraDeNegocioException extends RuntimeException {

    public RegraDeNegocioException(String mensagem) {
        super(mensagem);
    }
}

package pontoeixo.backend.compartilhado;

/** Lançada quando um serviço externo (Google) falha. Vira HTTP 502. */
public class IntegracaoExternaException extends RuntimeException {

    public IntegracaoExternaException(String mensagem, Throwable causa) {
        super(mensagem, causa);
    }
}

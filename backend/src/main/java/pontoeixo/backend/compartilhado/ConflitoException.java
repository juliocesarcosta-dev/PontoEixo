package pontoeixo.backend.compartilhado;

/** Lançada quando um dado único já existe (e-mail, CPF...). Vira HTTP 409. */
public class ConflitoException extends RuntimeException {

    public ConflitoException(String mensagem) {
        super(mensagem);
    }
}

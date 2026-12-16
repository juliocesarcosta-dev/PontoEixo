package pontoeixo.backend.compartilhado;

/**
 * Lançada quando um recurso não existe ou não pertence ao usuário logado.
 * <p>
 * Os dois casos devolvem 404 de propósito: assim ninguém descobre se um id
 * de outro proprietário existe.
 */
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException(String recurso, Long id) {
        super(recurso + " " + id + " não encontrado");
    }
}

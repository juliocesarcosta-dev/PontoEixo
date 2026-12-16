package pontoeixo.backend.usuario;

import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pontoeixo.backend.compartilhado.ConflitoException;

@Service
class AutenticacaoService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder codificadorDeSenha;

    AutenticacaoService(UsuarioRepository usuarios, PasswordEncoder codificadorDeSenha) {
        this.usuarios = usuarios;
        this.codificadorDeSenha = codificadorDeSenha;
    }

    /**
     * Cadastra um novo proprietário. O e-mail é guardado em minúsculas, para
     * "Ana@Email.com" e "ana@email.com" serem a mesma conta.
     */
    @Transactional
    UsuarioResponse registrar(RegistroRequest dados) {
        String email = dados.email().trim().toLowerCase(Locale.ROOT);
        if (usuarios.existsByEmail(email)) {
            throw new ConflitoException("Já existe uma conta com este e-mail");
        }
        Usuario usuario = usuarios.save(
                new Usuario(dados.nome().trim(), email, codificadorDeSenha.encode(dados.senha())));
        return UsuarioResponse.de(usuario);
    }
}

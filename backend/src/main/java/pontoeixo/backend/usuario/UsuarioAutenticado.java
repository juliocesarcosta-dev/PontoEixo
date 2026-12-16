package pontoeixo.backend.usuario;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.CredentialsContainer;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * O usuário logado, como o Spring Security o guarda na sessão.
 * <p>
 * Os controllers recebem este objeto com {@code @AuthenticationPrincipal} e
 * usam {@link #getId()} para filtrar os dados do proprietário. A senha é
 * apagada logo depois do login ({@link #eraseCredentials()}), então o hash
 * nunca vai para a tabela de sessões.
 */
public class UsuarioAutenticado implements UserDetails, CredentialsContainer {

    private static final List<GrantedAuthority> PERMISSOES =
            List.of(new SimpleGrantedAuthority("ROLE_PROPRIETARIO"));

    private final Long id;
    private final String nome;
    private final String email;
    private String senhaHash;

    public UsuarioAutenticado(Long id, String nome, String email, String senhaHash) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.senhaHash = senhaHash;
    }

    static UsuarioAutenticado de(Usuario usuario) {
        return new UsuarioAutenticado(usuario.getId(), usuario.getNome(), usuario.getEmail(),
                usuario.getSenhaHash());
    }

    public Long getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public String getPassword() {
        return senhaHash;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return PERMISSOES;
    }

    @Override
    public void eraseCredentials() {
        this.senhaHash = null;
    }
}

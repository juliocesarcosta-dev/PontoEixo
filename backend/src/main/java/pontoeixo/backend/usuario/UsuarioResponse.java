package pontoeixo.backend.usuario;

/** Dados públicos do usuário. Nunca inclui a senha. */
record UsuarioResponse(Long id, String nome, String email) {

    static UsuarioResponse de(Usuario usuario) {
        return new UsuarioResponse(usuario.getId(), usuario.getNome(), usuario.getEmail());
    }

    static UsuarioResponse de(UsuarioAutenticado usuario) {
        return new UsuarioResponse(usuario.getId(), usuario.getNome(), usuario.getEmail());
    }
}

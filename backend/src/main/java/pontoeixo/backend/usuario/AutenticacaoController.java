package pontoeixo.backend.usuario;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Cadastro, login e dados do usuário logado.
 * <p>
 * O logout ({@code POST /api/auth/logout}) é feito pelo filtro do Spring
 * Security, configurado em {@link ConfiguracaoSeguranca}.
 */
@Tag(name = "Autenticação")
@RestController
@RequestMapping("/api/auth")
class AutenticacaoController {

    private final AutenticacaoService autenticacaoService;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository repositorioDeContexto;
    private final SecurityContextHolderStrategy estrategiaDeContexto =
            SecurityContextHolder.getContextHolderStrategy();

    AutenticacaoController(AutenticacaoService autenticacaoService,
                           AuthenticationManager authenticationManager,
                           SecurityContextRepository repositorioDeContexto) {
        this.autenticacaoService = autenticacaoService;
        this.authenticationManager = authenticationManager;
        this.repositorioDeContexto = repositorioDeContexto;
    }

    @Operation(summary = "Cria a conta do proprietário")
    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    UsuarioResponse registrar(@Valid @RequestBody RegistroRequest dados) {
        return autenticacaoService.registrar(dados);
    }

    @Operation(summary = "Faz login e abre a sessão (cookie PONTOEIXO_SESSAO)")
    @PostMapping("/login")
    UsuarioResponse login(@Valid @RequestBody LoginRequest dados,
                          HttpServletRequest request, HttpServletResponse response) {
        Authentication autenticacao = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(dados.email(), dados.senha()));

        // Proteção contra fixação de sessão: quem já tinha uma sessão anônima
        // recebe um id novo depois do login.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }

        SecurityContext contexto = estrategiaDeContexto.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        estrategiaDeContexto.setContext(contexto);
        repositorioDeContexto.saveContext(contexto, request, response);

        return UsuarioResponse.de((UsuarioAutenticado) autenticacao.getPrincipal());
    }

    @Operation(summary = "Devolve o usuário da sessão atual")
    @GetMapping("/me")
    UsuarioResponse usuarioAtual(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return UsuarioResponse.de(usuario);
    }

    /**
     * Pedir o token já faz o Spring Security gravar o cookie XSRF-TOKEN. O
     * frontend chama esta rota uma vez, antes do primeiro POST.
     */
    @Operation(summary = "Gera o cookie XSRF-TOKEN para as requisições que alteram dados")
    @GetMapping("/csrf")
    CsrfResposta csrf(CsrfToken token) {
        return new CsrfResposta(token.getHeaderName(), token.getToken());
    }

    record CsrfResposta(String cabecalho, String token) {
    }
}

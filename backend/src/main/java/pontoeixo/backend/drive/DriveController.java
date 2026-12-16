package pontoeixo.backend.drive;

import java.net.URI;
import java.security.SecureRandom;
import java.util.Base64;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;
import pontoeixo.backend.usuario.UsuarioAutenticado;

@Tag(name = "Google Drive")
@RestController
@RequestMapping("/api/drive")
class DriveController {

    static final String ATRIBUTO_STATE = "pontoeixo.drive.state";

    private static final Logger log = LoggerFactory.getLogger(DriveController.class);
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final DriveService driveService;
    private final GoogleDriveProperties propriedades;

    DriveController(DriveService driveService, GoogleDriveProperties propriedades) {
        this.driveService = driveService;
        this.propriedades = propriedades;
    }

    @Operation(summary = "Diz se o Google Drive do usuário está conectado")
    @GetMapping("/conexao")
    StatusConexaoDrive status(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return driveService.status(usuario.getId());
    }

    /**
     * Começa a conexão. O {@code state} aleatório fica na sessão e é conferido
     * no callback, para ninguém conseguir ligar o Drive dele à conta de outra pessoa.
     */
    @Operation(summary = "Começa a conexão: devolve a URL de consentimento do Google")
    @PostMapping("/conexao")
    UrlDeAutorizacao conectar(HttpSession sessao) {
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String url = driveService.urlDeAutorizacao(state);
        sessao.setAttribute(ATRIBUTO_STATE, state);
        return new UrlDeAutorizacao(url);
    }

    /** Para onde o Google redireciona o navegador depois do consentimento. */
    @Operation(summary = "Callback do Google (chamado pelo navegador, não pelo frontend)")
    @GetMapping("/callback")
    ResponseEntity<Void> callback(@AuthenticationPrincipal UsuarioAutenticado usuario, HttpSession sessao,
                                  @RequestParam(required = false) String code,
                                  @RequestParam(required = false) String state,
                                  @RequestParam(required = false) String error) {
        Object esperado = sessao.getAttribute(ATRIBUTO_STATE);
        sessao.removeAttribute(ATRIBUTO_STATE);

        String resultado;
        if (error != null || code == null || state == null || !state.equals(esperado)) {
            resultado = "erro";
        } else {
            try {
                driveService.concluirConexao(usuario.getId(), code);
                resultado = "conectado";
            } catch (RuntimeException falha) {
                log.warn("Falha ao conectar o Google Drive do usuário {}", usuario.getId(), falha);
                resultado = "erro";
            }
        }
        URI destino = UriComponentsBuilder.fromUriString(propriedades.urlRetornoFrontend())
                .queryParam("drive", resultado)
                .build()
                .toUri();
        return ResponseEntity.status(HttpStatus.FOUND).location(destino).build();
    }

    @Operation(summary = "Desconecta o Google Drive e revoga o acesso")
    @DeleteMapping("/conexao")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void desconectar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        driveService.desconectar(usuario.getId());
    }

    record UrlDeAutorizacao(String urlAutorizacao) {
    }
}

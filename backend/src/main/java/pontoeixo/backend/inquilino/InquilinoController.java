package pontoeixo.backend.inquilino;

import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pontoeixo.backend.usuario.UsuarioAutenticado;

@Tag(name = "Inquilinos")
@RestController
@RequestMapping("/api/inquilinos")
class InquilinoController {

    private final InquilinoService inquilinoService;

    InquilinoController(InquilinoService inquilinoService) {
        this.inquilinoService = inquilinoService;
    }

    @Operation(summary = "Lista os inquilinos, com filtro opcional pelo imóvel onde moram")
    @GetMapping
    List<InquilinoResponse> listar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                   @RequestParam(required = false) Long imovelId) {
        return inquilinoService.listar(usuario.getId(), imovelId);
    }

    @GetMapping("/{id}")
    InquilinoResponse buscar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id) {
        return inquilinoService.buscar(usuario.getId(), id);
    }

    @Operation(summary = "Cadastra um inquilino. Com imovelId, o imóvel passa a ALUGADO")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    InquilinoResponse criar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                            @Valid @RequestBody InquilinoRequest dados) {
        return inquilinoService.criar(usuario.getId(), dados);
    }

    @Operation(summary = "Edita o inquilino; trocar o imovelId é uma mudança de imóvel")
    @PutMapping("/{id}")
    InquilinoResponse atualizar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id,
                                @Valid @RequestBody InquilinoRequest dados) {
        return inquilinoService.atualizar(usuario.getId(), id, dados);
    }

    @Operation(summary = "Registra que o inquilino saiu do imóvel (ele continua cadastrado)")
    @PostMapping("/{id}/saida")
    InquilinoResponse registrarSaida(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                     @PathVariable Long id) {
        return inquilinoService.registrarSaida(usuario.getId(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remover(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id) {
        inquilinoService.remover(usuario.getId(), id);
    }
}

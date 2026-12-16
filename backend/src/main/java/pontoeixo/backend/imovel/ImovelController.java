package pontoeixo.backend.imovel;

import java.util.List;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pontoeixo.backend.usuario.UsuarioAutenticado;

@Tag(name = "Imóveis")
@RestController
@RequestMapping("/api/imoveis")
class ImovelController {

    private final ImovelService imovelService;

    ImovelController(ImovelService imovelService) {
        this.imovelService = imovelService;
    }

    @Operation(summary = "Lista os imóveis, com filtro opcional por status")
    @GetMapping
    List<ImovelResponse> listar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                                @RequestParam(required = false) StatusImovel status) {
        return imovelService.listar(usuario.getId(), status);
    }

    @Operation(summary = "Quantidade de imóveis por status")
    @GetMapping("/resumo")
    ResumoImoveis resumo(@AuthenticationPrincipal UsuarioAutenticado usuario) {
        return imovelService.resumo(usuario.getId());
    }

    @GetMapping("/{id}")
    ImovelResponse buscar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id) {
        return imovelService.buscar(usuario.getId(), id);
    }

    @Operation(summary = "Cadastra um imóvel. Ele começa VAGO")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ImovelResponse criar(@AuthenticationPrincipal UsuarioAutenticado usuario,
                         @Valid @RequestBody ImovelRequest dados) {
        return imovelService.criar(usuario.getId(), dados);
    }

    @PutMapping("/{id}")
    ImovelResponse atualizar(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id,
                             @Valid @RequestBody ImovelRequest dados) {
        return imovelService.atualizar(usuario.getId(), id, dados);
    }

    @Operation(summary = "Coloca o imóvel em manutenção (EM_MANUTENCAO) ou tira dela (VAGO)")
    @PatchMapping("/{id}/status")
    ImovelResponse alterarStatus(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id,
                                 @Valid @RequestBody AlteracaoStatusRequest dados) {
        return imovelService.alterarStatus(usuario.getId(), id, dados.status());
    }

    @Operation(summary = "Remove o imóvel. Um imóvel alugado não pode ser removido")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remover(@AuthenticationPrincipal UsuarioAutenticado usuario, @PathVariable Long id) {
        imovelService.remover(usuario.getId(), id);
    }
}

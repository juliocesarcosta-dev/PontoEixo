package pontoeixo.backend.inquilino;

import java.time.LocalDate;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.br.CPF;

/**
 * Dados para cadastrar ou editar um inquilino.
 *
 * @param imovelId    imóvel onde ele mora; nulo se ainda não mora em nenhum
 * @param dataEntrada quando se mudou; se ficar vazio, vale a data de hoje
 */
public record InquilinoRequest(
        @NotBlank @Size(max = 120) String nome,
        @NotBlank @CPF(message = "CPF inválido") String cpf,
        @Email @Size(max = 254) String email,
        @Pattern(regexp = "[0-9()+\\- ]{8,20}", message = "deve conter só números, espaços, (, ), + e -")
        String telefone,
        Long imovelId,
        LocalDate dataEntrada,
        @Size(max = 1000) String observacoes) {
}

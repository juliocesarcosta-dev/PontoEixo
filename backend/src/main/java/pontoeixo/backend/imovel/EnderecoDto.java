package pontoeixo.backend.imovel;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EnderecoDto(
        @NotBlank @Size(max = 200) String logradouro,
        @NotBlank @Size(max = 20) String numero,
        @Size(max = 100) String complemento,
        @NotBlank @Size(max = 100) String bairro,
        @NotBlank @Size(max = 100) String cidade,
        @NotBlank @Pattern(regexp = "[A-Za-z]{2}", message = "deve ser a sigla do estado, ex.: SP") String uf,
        @NotBlank @Pattern(regexp = "\\d{5}-?\\d{3}", message = "deve ter o formato 00000-000") String cep) {

    Endereco paraEntidade() {
        return new Endereco(logradouro.trim(), numero.trim(), vazioParaNulo(complemento), bairro.trim(),
                cidade.trim(), uf.toUpperCase(), cep.replace("-", ""));
    }

    static EnderecoDto de(Endereco endereco) {
        String cep = endereco.getCep();
        return new EnderecoDto(endereco.getLogradouro(), endereco.getNumero(), endereco.getComplemento(),
                endereco.getBairro(), endereco.getCidade(), endereco.getUf(),
                cep.substring(0, 5) + "-" + cep.substring(5));
    }

    private static String vazioParaNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}

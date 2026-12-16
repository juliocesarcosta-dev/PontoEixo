package pontoeixo.backend.inquilino;

import java.time.Instant;
import java.time.LocalDate;

/**
 * @param imovel onde o inquilino mora agora (id e apelido); nulo se não mora em nenhum
 */
public record InquilinoResponse(
        Long id,
        String nome,
        String cpf,
        String email,
        String telefone,
        ImovelResumo imovel,
        LocalDate dataEntrada,
        String observacoes,
        Instant criadoEm,
        Instant atualizadoEm) {

    public record ImovelResumo(Long id, String apelido) {
    }

    static InquilinoResponse de(Inquilino inquilino, String apelidoDoImovel) {
        ImovelResumo imovel = inquilino.getImovelId() == null
                ? null
                : new ImovelResumo(inquilino.getImovelId(), apelidoDoImovel);
        return new InquilinoResponse(inquilino.getId(), inquilino.getNome(), formatarCpf(inquilino.getCpf()),
                inquilino.getEmail(), inquilino.getTelefone(), imovel, inquilino.getDataEntrada(),
                inquilino.getObservacoes(), inquilino.getCriadoEm(), inquilino.getAtualizadoEm());
    }

    private static String formatarCpf(String cpf) {
        return cpf.substring(0, 3) + "." + cpf.substring(3, 6) + "." + cpf.substring(6, 9) + "-"
                + cpf.substring(9);
    }
}

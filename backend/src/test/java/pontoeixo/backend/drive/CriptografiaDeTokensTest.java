package pontoeixo.backend.drive;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

class CriptografiaDeTokensTest {

    @Test
    void criptografaEDescriptografa() {
        CriptografiaDeTokens criptografia = new CriptografiaDeTokens(PropriedadesDeTeste.configuradas());

        String cifrado = criptografia.criptografar("1//refresh-token-do-google");

        assertThat(cifrado).doesNotContain("refresh-token");
        assertThat(criptografia.descriptografar(cifrado)).isEqualTo("1//refresh-token-do-google");
    }

    @Test
    void oMesmoTokenGeraTextosDiferentes() {
        CriptografiaDeTokens criptografia = new CriptografiaDeTokens(PropriedadesDeTeste.configuradas());
        assertThat(criptografia.criptografar("token")).isNotEqualTo(criptografia.criptografar("token"));
    }

    @Test
    void semChaveConfiguradaAvisaEmVezDeGuardarEmTextoPuro() {
        CriptografiaDeTokens criptografia = new CriptografiaDeTokens(PropriedadesDeTeste.semConfiguracao());
        assertThatThrownBy(() -> criptografia.criptografar("token")).isInstanceOf(RegraDeNegocioException.class);
    }
}

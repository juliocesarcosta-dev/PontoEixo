package pontoeixo.backend.drive;

import org.springframework.security.crypto.encrypt.Encryptors;
import org.springframework.security.crypto.encrypt.TextEncryptor;
import org.springframework.stereotype.Component;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

/**
 * Criptografa os refresh tokens com AES-256-GCM ({@link Encryptors#delux}).
 * Cada chamada usa um vetor de inicialização aleatório, então o mesmo token
 * criptografado duas vezes dá textos diferentes.
 */
@Component
class CriptografiaDeTokens {

    private final GoogleDriveProperties propriedades;
    private volatile TextEncryptor cifra;

    CriptografiaDeTokens(GoogleDriveProperties propriedades) {
        this.propriedades = propriedades;
    }

    String criptografar(String texto) {
        return cifra().encrypt(texto);
    }

    String descriptografar(String textoCriptografado) {
        return cifra().decrypt(textoCriptografado);
    }

    /** Criada só no primeiro uso, para a aplicação subir mesmo sem a chave configurada. */
    private TextEncryptor cifra() {
        if (cifra == null) {
            if (propriedades.chaveCriptografia() == null || propriedades.saltCriptografia() == null) {
                throw new RegraDeNegocioException("A criptografia dos tokens do Google Drive não está configurada");
            }
            cifra = Encryptors.delux(propriedades.chaveCriptografia(), propriedades.saltCriptografia());
        }
        return cifra;
    }
}

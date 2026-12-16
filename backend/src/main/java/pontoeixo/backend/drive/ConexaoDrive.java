package pontoeixo.backend.drive;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** O vínculo de um usuário com o Google Drive dele. */
@Entity
@Table(name = "conexoes_drive")
public class ConexaoDrive {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false, unique = true, updatable = false)
    private Long usuarioId;

    /** Refresh token do Google, criptografado. Nunca é guardado em texto puro. */
    @Column(name = "refresh_token_criptografado", nullable = false, length = 1024)
    private String refreshTokenCriptografado;

    /** Id da pasta "PontoEixo" no Drive; nulo até o primeiro envio. */
    @Column(name = "pasta_id", length = 200)
    private String pastaId;

    @Column(name = "conectado_em", nullable = false)
    private Instant conectadoEm;

    protected ConexaoDrive() {
        // exigido pelo JPA
    }

    ConexaoDrive(Long usuarioId, String refreshTokenCriptografado, Instant conectadoEm) {
        this.usuarioId = usuarioId;
        renovar(refreshTokenCriptografado, conectadoEm);
    }

    void renovar(String refreshTokenCriptografado, Instant conectadoEm) {
        this.refreshTokenCriptografado = refreshTokenCriptografado;
        this.conectadoEm = conectadoEm;
    }

    void usarPasta(String pastaId) {
        this.pastaId = pastaId;
    }

    public Long getUsuarioId() {
        return usuarioId;
    }

    public String getRefreshTokenCriptografado() {
        return refreshTokenCriptografado;
    }

    public String getPastaId() {
        return pastaId;
    }

    public Instant getConectadoEm() {
        return conectadoEm;
    }
}

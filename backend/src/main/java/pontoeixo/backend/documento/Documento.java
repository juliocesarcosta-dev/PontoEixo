package pontoeixo.backend.documento;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

/** Registro de um arquivo enviado ao Google Drive do usuário. */
@Entity
@Table(name = "documentos")
public class Documento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "proprietario_id", nullable = false, updatable = false)
    private Long proprietarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoDocumento tipo;

    @Column(name = "nome_arquivo", nullable = false, length = 255)
    private String nomeArquivo;

    @Column(name = "tipo_conteudo", nullable = false, length = 100)
    private String tipoConteudo;

    @Column(name = "tamanho_bytes", nullable = false)
    private long tamanhoBytes;

    @Column(name = "drive_arquivo_id", nullable = false, length = 200)
    private String driveArquivoId;

    @Column(name = "drive_link", length = 500)
    private String driveLink;

    /** Inquilino do contrato; nulo para relatórios e backups. */
    @Column(name = "inquilino_id")
    private Long inquilinoId;

    @CreationTimestamp
    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    protected Documento() {
        // exigido pelo JPA
    }

    Documento(Long proprietarioId, TipoDocumento tipo, String nomeArquivo, String tipoConteudo,
              long tamanhoBytes, String driveArquivoId, String driveLink, Long inquilinoId) {
        this.proprietarioId = proprietarioId;
        this.tipo = tipo;
        this.nomeArquivo = nomeArquivo;
        this.tipoConteudo = tipoConteudo;
        this.tamanhoBytes = tamanhoBytes;
        this.driveArquivoId = driveArquivoId;
        this.driveLink = driveLink;
        this.inquilinoId = inquilinoId;
    }

    public Long getId() {
        return id;
    }

    public Long getProprietarioId() {
        return proprietarioId;
    }

    public TipoDocumento getTipo() {
        return tipo;
    }

    public String getNomeArquivo() {
        return nomeArquivo;
    }

    public String getTipoConteudo() {
        return tipoConteudo;
    }

    public long getTamanhoBytes() {
        return tamanhoBytes;
    }

    public String getDriveArquivoId() {
        return driveArquivoId;
    }

    public String getDriveLink() {
        return driveLink;
    }

    public Long getInquilinoId() {
        return inquilinoId;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }
}

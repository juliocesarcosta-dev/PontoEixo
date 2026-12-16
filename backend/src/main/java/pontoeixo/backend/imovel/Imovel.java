package pontoeixo.backend.imovel;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import pontoeixo.backend.compartilhado.RegraDeNegocioException;

/**
 * Um imóvel do proprietário.
 * <p>
 * As mudanças de status ficam em métodos da própria entidade ({@link #ocupar()},
 * {@link #desocupar()}...), para as regras não se espalharem pelos serviços.
 */
@Entity
@Table(name = "imoveis")
public class Imovel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Id do usuário dono. É só o id, sem relação JPA, para manter os módulos separados. */
    @Column(name = "proprietario_id", nullable = false, updatable = false)
    private Long proprietarioId;

    @Column(nullable = false, length = 100)
    private String apelido;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoImovel tipo;

    @Embedded
    private Endereco endereco;

    @Column(name = "valor_aluguel", precision = 12, scale = 2)
    private BigDecimal valorAluguel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusImovel status = StatusImovel.VAGO;

    @Column(length = 1000)
    private String observacoes;

    /** Latitude e longitude ficam juntas: as duas preenchidas ou as duas nulas. */
    private Double latitude;

    private Double longitude;

    @CreationTimestamp
    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @UpdateTimestamp
    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected Imovel() {
        // exigido pelo JPA
    }

    public Imovel(Long proprietarioId, String apelido, TipoImovel tipo, Endereco endereco,
                  BigDecimal valorAluguel, String observacoes) {
        this.proprietarioId = proprietarioId;
        atualizarDados(apelido, tipo, endereco, valorAluguel, observacoes);
    }

    void atualizarDados(String apelido, TipoImovel tipo, Endereco endereco,
                        BigDecimal valorAluguel, String observacoes) {
        this.apelido = apelido;
        this.tipo = tipo;
        this.endereco = endereco;
        this.valorAluguel = valorAluguel;
        this.observacoes = observacoes;
    }

    /** Marca a posição no mapa; nulo apaga a localização. */
    void localizarEm(Localizacao localizacao) {
        this.latitude = localizacao == null ? null : localizacao.latitude();
        this.longitude = localizacao == null ? null : localizacao.longitude();
    }

    /** Um inquilino entrou: VAGO vira ALUGADO. Um imóvel ALUGADO pode receber mais inquilinos. */
    void ocupar() {
        if (status == StatusImovel.EM_MANUTENCAO) {
            throw new RegraDeNegocioException(
                    "O imóvel \"" + apelido + "\" está em manutenção e não pode receber inquilinos");
        }
        status = StatusImovel.ALUGADO;
    }

    /** O último inquilino saiu. */
    void desocupar() {
        if (status == StatusImovel.ALUGADO) {
            status = StatusImovel.VAGO;
        }
    }

    void colocarEmManutencao() {
        if (status == StatusImovel.ALUGADO) {
            throw new RegraDeNegocioException(
                    "Um imóvel alugado não pode entrar em manutenção. Desvincule os inquilinos antes");
        }
        status = StatusImovel.EM_MANUTENCAO;
    }

    void liberarDaManutencao() {
        if (status == StatusImovel.EM_MANUTENCAO) {
            status = StatusImovel.VAGO;
        }
    }

    public Long getId() {
        return id;
    }

    public Long getProprietarioId() {
        return proprietarioId;
    }

    public String getApelido() {
        return apelido;
    }

    public TipoImovel getTipo() {
        return tipo;
    }

    public Endereco getEndereco() {
        return endereco;
    }

    public BigDecimal getValorAluguel() {
        return valorAluguel;
    }

    public StatusImovel getStatus() {
        return status;
    }

    public String getObservacoes() {
        return observacoes;
    }

    public Localizacao getLocalizacao() {
        return latitude == null ? null : new Localizacao(latitude, longitude);
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}

package pontoeixo.backend.inquilino;

import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "inquilinos")
public class Inquilino {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "proprietario_id", nullable = false, updatable = false)
    private Long proprietarioId;

    @Column(nullable = false, length = 120)
    private String nome;

    /** Só os 11 dígitos, sem pontos nem hífen. */
    @Column(nullable = false, length = 11)
    private String cpf;

    @Column(length = 254)
    private String email;

    @Column(length = 20)
    private String telefone;

    /** Imóvel onde o inquilino mora agora; nulo se não mora em nenhum. */
    @Column(name = "imovel_id")
    private Long imovelId;

    @Column(name = "data_entrada")
    private LocalDate dataEntrada;

    @Column(length = 1000)
    private String observacoes;

    @CreationTimestamp
    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm;

    @UpdateTimestamp
    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    protected Inquilino() {
        // exigido pelo JPA
    }

    public Inquilino(Long proprietarioId, String nome, String cpf, String email, String telefone,
                     String observacoes) {
        this.proprietarioId = proprietarioId;
        atualizarDados(nome, cpf, email, telefone, observacoes);
    }

    void atualizarDados(String nome, String cpf, String email, String telefone, String observacoes) {
        this.nome = nome;
        this.cpf = cpf;
        this.email = email;
        this.telefone = telefone;
        this.observacoes = observacoes;
    }

    void morarEm(Long imovelId, LocalDate dataEntrada) {
        this.imovelId = imovelId;
        this.dataEntrada = dataEntrada;
    }

    void sairDoImovel() {
        this.imovelId = null;
        this.dataEntrada = null;
    }

    public Long getId() {
        return id;
    }

    public Long getProprietarioId() {
        return proprietarioId;
    }

    public String getNome() {
        return nome;
    }

    public String getCpf() {
        return cpf;
    }

    public String getEmail() {
        return email;
    }

    public String getTelefone() {
        return telefone;
    }

    public Long getImovelId() {
        return imovelId;
    }

    public LocalDate getDataEntrada() {
        return dataEntrada;
    }

    public String getObservacoes() {
        return observacoes;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}

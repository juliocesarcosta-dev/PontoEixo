package pontoeixo.backend.imovel;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Endereço do imóvel, guardado nas colunas da própria tabela {@code imoveis}. */
@Embeddable
public class Endereco {

    @Column(nullable = false, length = 200)
    private String logradouro;

    @Column(nullable = false, length = 20)
    private String numero;

    @Column(length = 100)
    private String complemento;

    @Column(nullable = false, length = 100)
    private String bairro;

    @Column(nullable = false, length = 100)
    private String cidade;

    @Column(nullable = false, length = 2)
    private String uf;

    /** Só os 8 dígitos, sem hífen. */
    @Column(nullable = false, length = 8)
    private String cep;

    protected Endereco() {
        // exigido pelo JPA
    }

    public Endereco(String logradouro, String numero, String complemento, String bairro,
                    String cidade, String uf, String cep) {
        this.logradouro = logradouro;
        this.numero = numero;
        this.complemento = complemento;
        this.bairro = bairro;
        this.cidade = cidade;
        this.uf = uf;
        this.cep = cep;
    }

    public String getLogradouro() {
        return logradouro;
    }

    public String getNumero() {
        return numero;
    }

    public String getComplemento() {
        return complemento;
    }

    public String getBairro() {
        return bairro;
    }

    public String getCidade() {
        return cidade;
    }

    public String getUf() {
        return uf;
    }

    public String getCep() {
        return cep;
    }
}

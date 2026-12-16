CREATE TABLE imoveis (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proprietario_id BIGINT        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    apelido         VARCHAR(100)  NOT NULL,
    tipo            VARCHAR(30)   NOT NULL,
    logradouro      VARCHAR(200)  NOT NULL,
    numero          VARCHAR(20)   NOT NULL,
    complemento     VARCHAR(100),
    bairro          VARCHAR(100)  NOT NULL,
    cidade          VARCHAR(100)  NOT NULL,
    uf              VARCHAR(2)      NOT NULL,
    cep             VARCHAR(8)      NOT NULL,
    valor_aluguel   NUMERIC(12, 2) CHECK (valor_aluguel >= 0),
    status          VARCHAR(20)   NOT NULL DEFAULT 'VAGO'
                        CHECK (status IN ('VAGO', 'ALUGADO', 'EM_MANUTENCAO')),
    observacoes     VARCHAR(1000),
    criado_em       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    atualizado_em   TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX imoveis_proprietario_status_ix ON imoveis (proprietario_id, status);

CREATE TABLE inquilinos (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proprietario_id BIGINT        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    nome            VARCHAR(120)  NOT NULL,
    cpf             VARCHAR(11)     NOT NULL,
    email           VARCHAR(254),
    telefone        VARCHAR(20),
    -- RESTRICT: o banco também impede apagar um imóvel que ainda tem inquilinos.
    imovel_id       BIGINT        REFERENCES imoveis (id) ON DELETE RESTRICT,
    data_entrada    DATE,
    observacoes     VARCHAR(1000),
    criado_em       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    atualizado_em   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    -- O mesmo CPF pode existir para proprietários diferentes, mas não duas vezes para o mesmo.
    CONSTRAINT inquilinos_proprietario_cpf_uk UNIQUE (proprietario_id, cpf)
);

CREATE INDEX inquilinos_imovel_ix ON inquilinos (imovel_id);

CREATE TABLE conexoes_drive (
    id                          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id                  BIGINT        NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    refresh_token_criptografado VARCHAR(1024) NOT NULL,
    pasta_id                    VARCHAR(200),
    conectado_em                TIMESTAMPTZ   NOT NULL,
    CONSTRAINT conexoes_drive_usuario_uk UNIQUE (usuario_id)
);

CREATE TABLE documentos (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proprietario_id  BIGINT       NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
    tipo             VARCHAR(20)  NOT NULL CHECK (tipo IN ('CONTRATO', 'RELATORIO', 'BACKUP')),
    nome_arquivo     VARCHAR(255) NOT NULL,
    tipo_conteudo    VARCHAR(100) NOT NULL,
    tamanho_bytes    BIGINT       NOT NULL,
    drive_arquivo_id VARCHAR(200) NOT NULL,
    drive_link       VARCHAR(500),
    -- Se o inquilino for removido, o contrato continua no Drive e no histórico.
    inquilino_id     BIGINT       REFERENCES inquilinos (id) ON DELETE SET NULL,
    criado_em        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX documentos_proprietario_ix ON documentos (proprietario_id, criado_em DESC);
CREATE INDEX documentos_inquilino_ix ON documentos (inquilino_id);

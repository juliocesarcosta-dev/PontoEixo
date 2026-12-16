-- Posição do imóvel no mapa. Opcional: imóveis antigos ou sem endereço
-- encontrado ficam sem localização até o proprietário marcar no mapa.
ALTER TABLE imoveis
    ADD COLUMN latitude  DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION,
    ADD CONSTRAINT ck_imoveis_localizacao_completa
        CHECK ((latitude IS NULL) = (longitude IS NULL)),
    ADD CONSTRAINT ck_imoveis_latitude  CHECK (latitude  BETWEEN -90  AND 90),
    ADD CONSTRAINT ck_imoveis_longitude CHECK (longitude BETWEEN -180 AND 180);

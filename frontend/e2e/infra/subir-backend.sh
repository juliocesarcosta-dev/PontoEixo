#!/usr/bin/env bash
# Sobe um Postgres limpo e o backend apontando para ele (usado pelo playwright.config.ts).
set -euo pipefail

CONTAINER=pontoeixo-e2e
PORTA_BANCO=5434
RAIZ="$(cd "$(dirname "$0")/../../.." && pwd)"

docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
docker run -d --rm --name "$CONTAINER" \
  -e POSTGRES_USER=pontoeixo -e POSTGRES_PASSWORD=pontoeixo -e POSTGRES_DB=pontoeixo \
  -p "$PORTA_BANCO:5432" postgres:18-alpine >/dev/null

for _ in $(seq 1 60); do
  docker exec "$CONTAINER" pg_isready -U pontoeixo -d pontoeixo >/dev/null 2>&1 && break
  sleep 1
done

cd "$RAIZ/backend"
export DB_URL="jdbc:postgresql://localhost:$PORTA_BANCO/pontoeixo"
export DB_USUARIO=pontoeixo DB_SENHA=pontoeixo
export SERVER_PORT="${PORTA_BACKEND:-8090}"
# Sem credenciais do Google: o Drive fica "não configurado", e os testes contam com isso.
export GOOGLE_CLIENT_ID="" GOOGLE_CLIENT_SECRET=""
exec ./mvnw -q spring-boot:run

#!/usr/bin/env bash
# Arranca PostgreSQL y Keycloak y espera a que estén listos.
set -euo pipefail
cd "$(dirname "$0")"

docker compose up -d

esperar() { # servicio, intentos
  local servicio=$1 intentos=$2 estado
  for ((i=1; i<=intentos; i++)); do
    estado=$(docker inspect -f '{{.State.Health.Status}}' "empresa-ejemplo-${servicio}-1" 2>/dev/null || echo desconocido)
    [[ $estado == healthy ]] && { echo "  $servicio listo"; return 0; }
    sleep 3
  done
  echo "ERROR: $servicio no llegó a estar listo (último estado: $estado)" >&2
  docker compose logs --tail 40 "$servicio" >&2
  return 1
}

echo "Esperando a los servicios..."
esperar postgres 40
esperar keycloak 100

cat <<TXT

Entorno listo.
  PostgreSQL : jdbc:postgresql://localhost:55432/tickets  (usuario tickets / tickets-prueba-2026)
  Keycloak   : http://localhost:8081  (admin / admin-prueba-2026)
  Issuer OIDC: http://localhost:8081/realms/empresa
  Comprobar  : node comprobar.mjs
TXT

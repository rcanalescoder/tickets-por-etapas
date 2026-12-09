#!/usr/bin/env bash
# Para el entorno. Con --borrar elimina también los volúmenes (datos de la base).
set -euo pipefail
cd "$(dirname "$0")"

if [[ ${1:-} == --borrar ]]; then
  docker compose down --volumes
  echo "Entorno parado y volúmenes borrados."
else
  docker compose down
  echo "Entorno parado (los datos se conservan; usa --borrar para eliminarlos)."
fi

#!/usr/bin/env bash
# Aplica las migraciones de supabase/migrations a la base de producción.
# NO carga supabase/seed.sql (tiene usuarios y contraseñas de prueba).
#
#   DB_URL='postgresql://postgres:CLAVE@HOST:5432/postgres' deploy/migrar.sh
set -euo pipefail
: "${DB_URL:?Definí DB_URL con la cadena de conexión de Postgres}"
cd "$(dirname "$0")/.."
npx --yes supabase@latest db push --db-url "$DB_URL"
echo "Migraciones aplicadas. Creá el primer usuario con: node scripts/crear-admin.mjs <email> admin \"Nombre\""

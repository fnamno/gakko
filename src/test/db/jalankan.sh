#!/usr/bin/env bash
# Uji RPC & RLS terhadap PostgreSQL + PostgREST lokal (max-rows 1000).
# Butuh: psql, server PostgreSQL uji (PGHOST/PGPORT/PGUSER superuser), dan biner postgrest (POSTGREST=/path).
# PERINGATAN: database "gakko_uji" dihapus dan dibuat ulang. Jangan arahkan ke server produksi.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export PGHOST="${PGHOST:-/tmp}" PGPORT="${PGPORT:-5432}" PGUSER="${PGUSER:-postgres}"
POSTGREST="${POSTGREST:-postgrest}"
q() { psql -q -v ON_ERROR_STOP=1 "$@"; }
q -d postgres -c "drop database if exists gakko_uji with (force)" -c "create database gakko_uji"
for f in src/test/db/stub.sql supabase/migrations/*.sql src/test/db/seed.sql; do q -d gakko_uji -f "$f" >/dev/null; done

definer=$(q -d gakko_uji -tA -c "select count(*) from pg_proc where proname in ('cari_akun','ringkasan_absensi','jumlah_pengumpulan') and prosecdef")
[ "$definer" = 0 ] || { echo "Ada RPC SECURITY DEFINER"; exit 1; }

conf=$(mktemp)
cat > "$conf" <<CONF
db-uri="postgres://authenticator:x@localhost:$PGPORT/gakko_uji"
db-schemas="public"
db-anon-role="anon"
jwt-secret="rahasia-uji-rahasia-uji-rahasia-uji"
db-max-rows=1000
server-port=3999
CONF
"$POSTGREST" "$conf" >/dev/null 2>&1 &
pid=$!
trap 'kill $pid; rm -f "$conf"' EXIT
until curl -sf -o /dev/null http://localhost:3999/; do kill -0 $pid; sleep 0.3; done
UJI_POSTGREST_URL=http://localhost:3999 npx vitest run src/test/db --testTimeout=60000

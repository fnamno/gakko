#!/usr/bin/env bash
# Uji RPC & RLS terhadap PostgreSQL + PostgREST lokal (max-rows 1000).
# Butuh: psql, server PostgreSQL uji (PGHOST/PGPORT/PGUSER superuser), dan biner postgrest (POSTGREST=/path).
# PERINGATAN: database "gakko_uji" dihapus dan dibuat ulang. Jangan arahkan ke server produksi.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export PGHOST="${PGHOST:-/tmp}" PGPORT="${PGPORT:-5432}" PGUSER="${PGUSER:-postgres}"
POSTGREST="${POSTGREST:-postgrest}"
q() { psql -q -v ON_ERROR_STOP=1 "$@"; }
siapkan() { # $1: seed tambahan (opsional)
  local tambahan="${1:-}"
  q -d postgres -c "drop database if exists gakko_uji with (force)" -c "create database gakko_uji"
  for f in src/test/db/stub.sql supabase/migrations/*.sql src/test/db/seed.sql $tambahan; do q -d gakko_uji -f "$f" >/dev/null; done
}
siapkan

definer=$(q -d gakko_uji -tA -c "select count(*) from pg_proc where proname in ('cari_akun','ringkasan_absensi','jumlah_pengumpulan','rekap_pekan','rekap_kelas','kepatuhan_guru') and prosecdef")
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
# Tiap berkas tes memakai database baru; <nama>.seed.sql dipakai bila ada.
for t in src/test/db/*.db.test.ts; do
  ekstra="${t%.db.test.ts}.seed.sql"
  [ -f "$ekstra" ] || ekstra=""
  siapkan "$ekstra"
  psql -q -d gakko_uji -c "notify pgrst, 'reload schema'" && sleep 2
  UJI_POSTGREST_URL=http://localhost:3999 npx vitest run "$t" --testTimeout=120000
done

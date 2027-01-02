#!/bin/sh
# Cadangan database. Butuh pg_dump dan DATABASE_URL (Supabase → Connect → connection string).
# Foto di Storage TIDAK ikut.
set -eu
: "${DATABASE_URL:?isi DATABASE_URL dulu}"
mkdir -p cadangan && chmod 700 cadangan
berkas="cadangan/gakko-$(date +%Y%m%d-%H%M).dump"
umask 077
pg_dump "$DATABASE_URL" --format=custom --schema=public --schema=auth --file="$berkas"
echo "Tersimpan: $berkas"
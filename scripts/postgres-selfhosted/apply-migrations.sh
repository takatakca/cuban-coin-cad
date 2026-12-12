#!/usr/bin/env bash
# CCT — applique toutes les migrations sur un PostgreSQL VIERGE et jetable.
# Signé Taktak, 2026-12-05.
#
# Usage :
#   PGURL=postgresql://postgres:postgres@localhost:5432/cct_harness \
#     scripts/postgres-selfhosted/apply-migrations.sh
#
# Garde-fous :
#   - refuse toute URL qui ne pointe pas vers localhost/127.0.0.1/postgres (service CI) ;
#   - refuse une base qui contient déjà des tables dans public ;
#   - chaque migration dans sa propre transaction, arrêt à la première erreur.
# Jamais contre la base Coolify réelle : celle-ci exige sauvegarde
# restaurable vérifiée + autorisation de Matt (voir docs/POSTGRES_COOLIFY_MIGRATION.md).
set -euo pipefail

: "${PGURL:?PGURL requis (base jetable locale)}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
HERE="$ROOT/scripts/postgres-selfhosted"

case "$PGURL" in
  *@localhost[:/]*|*@127.0.0.1[:/]*|*@postgres[:/]*) ;;
  *) echo "REFUS : PGURL doit viser une base jetable locale (localhost/127.0.0.1/postgres)." >&2; exit 2 ;;
esac

PSQL=(psql "$PGURL" -X -q -v ON_ERROR_STOP=1 --no-psqlrc)

# A localhost hostname alone is not proof of an isolated database:
# it can also be an SSH/port-forward into a production Coolify service.
# Insist on the CI-specific database name AND zero pre-existing user tables
# in ALL application schemas, not only public.
db_name=$("${PSQL[@]}" -tAc "select current_database()")
if [ "$db_name" != "cct_harness" ]; then
  echo "REFUS : seules les bases jetables nommées cct_harness sont permises (actuelle : $db_name)." >&2
  exit 3
fi

existing=$("${PSQL[@]}" -tAc "select count(*) from pg_catalog.pg_tables where schemaname !~ '^pg_' and schemaname <> 'information_schema'")
if [ "$existing" != "0" ]; then
  echo "REFUS : la base contient déjà $existing table(s) applicative(s) — base non vierge." >&2
  exit 3
fi

echo "== Couche de compatibilité"
"${PSQL[@]}" -1 -f "$HERE/00_supabase_compat.sql"

count=0
for f in $(ls "$ROOT"/supabase/migrations/*.sql | sort); do
  count=$((count+1))
  printf '== [%02d] %s\n' "$count" "$(basename "$f")"
  "${PSQL[@]}" -1 -f "$f"
done
echo "== $count migrations appliquées sans erreur."

echo "== Tests de rôles et de garde-fous financiers"
"${PSQL[@]}" -f "$HERE/role-tests.sql"

echo "== Tests fonctionnels des cotations (conversion, Canada, Cuba)"
"${PSQL[@]}" -f "$HERE/quote-functional-tests.sql"

echo "== Test de concurrence des cotations"
PGURL="$PGURL" bash "$HERE/quote-concurrency-test.sh"

echo "== Preflight financier (lecture seule)"
"${PSQL[@]}" -f "$ROOT/scripts/finance-release-preflight.sql"

echo "== Réconciliation du grand livre (lecture seule)"
"${PSQL[@]}" -f "$ROOT/scripts/finance-ledger-reconciliation.sql"

echo "OK — banc PostgreSQL auto-hébergé terminé."

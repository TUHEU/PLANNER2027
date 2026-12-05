#!/usr/bin/env bash
# update.sh — met à jour le Planner 2027 SANS toucher à la base de données.
# Usage :  ./update.sh            (depuis la racine du projet)
# Variables optionnelles :
#   PORT=5000  APP_NAME=planner-2027  SKIP_FRONT=1 (ne pas recompiler le front)
#   COOKIE_SECURE=1   à mettre derrière HTTPS
#   WEB_ROOT=/var/www/planner-2027   dossier servi par nginx
#
# Garanties pour la base (backend/planner.db) :
#   - elle n'est jamais supprimée, écrasée ni modifiée par ce script ;
#   - une sauvegarde cohérente est faite AVANT toute mise à jour (dossier backups/) ;
#   - si la base est suivie par git, la mise à jour est refusée (git pourrait l'écraser) ;
#   - le nombre de comptes / pages est vérifié avant et après.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_NAME="${APP_NAME:-planner-2027}"
PORT="${PORT:-5000}"
DB="backend/planner.db"
cd "$ROOT"

PY=python3
[ -x backend/.venv/bin/python ] && PY="backend/.venv/bin/python"

counts() { # affiche "comptes pages" ou "- -"
  "$PY" - "$DB" <<'PYEOF'
import sqlite3, sys
try:
    c = sqlite3.connect("file:%s?mode=ro" % sys.argv[1], uri=True)
    def n(t):
        try: return c.execute("SELECT COUNT(*) FROM %s" % t).fetchone()[0]
        except sqlite3.Error: return 0
    print(n("users"), n("pages") + n("legacy_pages"))
except Exception:
    print("- -")
PYEOF
}

echo "==> 1/6 Protection de la base de données"
BEFORE="- -"
if [ -f "$DB" ]; then
  if [ -d .git ] && git ls-files --error-unmatch "$DB" >/dev/null 2>&1; then
    echo "    ERREUR : $DB est suivie par git. Retire-la du dépôt (git rm --cached $DB) puis relance."
    exit 1
  fi
  mkdir -p backups
  STAMP="$(date +%Y%m%d-%H%M%S)"
  "$PY" - "$DB" "backups/planner-$STAMP.db" <<'PYEOF'
import sqlite3, sys
src = sqlite3.connect(sys.argv[1]); dst = sqlite3.connect(sys.argv[2])
src.backup(dst)
ok = dst.execute("PRAGMA integrity_check").fetchone()[0]
dst.close(); src.close()
if ok != "ok":
    sys.exit("sauvegarde invalide : " + ok)
PYEOF
  chmod 600 "backups/planner-$STAMP.db" 2>/dev/null || true
  ls -1t backups/planner-*.db 2>/dev/null | tail -n +11 | xargs -r rm --
  BEFORE="$(counts)"
  echo "    sauvegarde : backups/planner-$STAMP.db"
  echo "    avant : comptes/pages = $BEFORE"
else
  echo "    (aucune base existante : elle sera créée au premier démarrage)"
fi

echo "==> 2/6 Récupération du code"
if [ -d .git ]; then
  git pull --ff-only
else
  echo "    (pas de dépôt git : étape ignorée)"
fi

echo "==> 3/6 Backend Flask (venv + dépendances)"
[ -d backend/.venv ] || python3 -m venv backend/.venv
backend/.venv/bin/pip install --quiet --upgrade pip
backend/.venv/bin/pip install --quiet -r backend/requirements.txt

echo "==> 4/6 Frontend React"
if [ "${SKIP_FRONT:-0}" = "1" ]; then
  echo "    SKIP_FRONT=1 : on garde frontend/dist tel quel"
elif command -v npm >/dev/null 2>&1; then
  (cd frontend && npm install --no-audit --no-fund && npm run build)
else
  echo "    npm introuvable : on garde le frontend/dist déjà compilé"
fi

echo "==> 5/6 Redémarrage"
export PORT
[ -n "${COOKIE_SECURE:-}" ] && export COOKIE_SECURE
if command -v pm2 >/dev/null 2>&1; then
  if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
    pm2 restart "$APP_NAME" --update-env
  else
    pm2 start backend/app.py --name "$APP_NAME" --interpreter "$ROOT/backend/.venv/bin/python"
  fi
  pm2 save >/dev/null 2>&1 || true
  echo "    PM2 : $APP_NAME actif sur le port $PORT"
else
  echo "    PM2 absent. Pour lancer à la main :"
  echo "      cd backend && PORT=$PORT .venv/bin/python app.py"
fi
if [ -d "${WEB_ROOT:-/var/www/planner-2027}" ]; then
  rsync -a --delete frontend/dist/ "${WEB_ROOT:-/var/www/planner-2027}/"
  echo "    Front copié dans ${WEB_ROOT:-/var/www/planner-2027} (nginx)"
fi

echo "==> 6/6 Vérification de la base"
if [ -f "$DB" ]; then
  sleep 1
  AFTER="$(counts)"
  echo "    après : comptes/pages = $AFTER"
  if [ "$BEFORE" != "- -" ] && [ "$BEFORE" != "$AFTER" ]; then
    echo "    ⚠ ATTENTION : les chiffres ont changé. Sauvegarde disponible dans backups/ (dernier fichier)."
    echo "      Restauration : cp backups/planner-$STAMP.db $DB && pm2 restart $APP_NAME"
    exit 2
  fi
  echo "    ✓ base intacte"
fi
echo "Terminé."

#!/bin/sh
# Déploiement de Recettio sur le VPS (lancé par le projet Docker « recettio-build »).
# 1. récupère la branche demandée depuis GitHub (clé de déploiement en lecture seule) ;
# 2. applique le schéma et le catalogue à la base rc-sb-db (scripts rejouables) ;
# 3. construit l'image et relance le conteneur recettio-web.
set -e
BRANCHE="${BRANCHE:-dev}"
SRC=/opt/recettio/src
export GIT_SSH_COMMAND="ssh -i /root/.ssh/recettio_deploy -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"

if [ ! -d "$SRC/.git" ]; then
  git clone -q git@github.com:TOUFATECH/recettio.git "$SRC"
fi
cd "$SRC"
git fetch -q origin "$BRANCHE"
git reset -q --hard "origin/$BRANCHE"
echo "COMMIT $(git log -1 --format='%h %s')"

# Clé de l'IA : copiée dans un fichier lisible par root seulement, jamais affichée
umask 077
if [ -n "$ANTHROPIC_API_KEY" ]; then printf 'ANTHROPIC_API_KEY=%s\n' "$ANTHROPIC_API_KEY" > /opt/recettio/ia.env; fi

# Appels du serveur vers Supabase par le réseau Docker interne (sans passer par Cloudflare)
grep -q '^SUPABASE_URL_INTERNE=' /opt/recettio/site.env || echo 'SUPABASE_URL_INTERNE=http://rc-sb-envoy:8000' >> /opt/recettio/site.env

for f in supabase/migrations/*.sql; do
  echo "SQL $f"
  docker exec -i rc-sb-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -X -q < "$f" 2>&1 | grep -v -e NOTICE -e '^$' | tail -3
done
docker exec rc-sb-db psql -U postgres -d postgres -tA -c "select 'RECETTES ' || count(*) from public.recettes"
# PostgREST relit le schéma (nouvelles fonctions et colonnes)
docker exec rc-sb-db psql -U postgres -d postgres -q -c "notify pgrst, 'reload schema'"

docker compose -f deploy/docker-compose.yml --env-file /opt/recettio/site.env up -d --build 2>&1 | tail -6
sleep 8
docker ps --filter name=recettio-web --format '{{.Names}} {{.Status}}'
docker exec recettio-web wget -qO- http://127.0.0.1:3000/robots.txt | head -3
echo DEPLOY_OK

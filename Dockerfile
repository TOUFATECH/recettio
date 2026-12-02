# Image Docker de Recettio (Next.js en mode « standalone »), construite sur le VPS par deploy/deployer.sh.
# Node.js 26 : version LTS active (support jusqu'en avril 2029).

# 1. Dépendances
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2. Construction : les variables NEXT_PUBLIC_* sont figées dans le code envoyé au navigateur
FROM node:26-alpine AS build
WORKDIR /app
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# 3. Exécution : seulement le serveur autonome, sans les sources ni les outils de construction
FROM node:26-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# Utilisateur sans droits d'administration
RUN addgroup -S recettio && adduser -S recettio -G recettio
COPY --from=build --chown=recettio:recettio /app/.next/standalone ./
COPY --from=build --chown=recettio:recettio /app/.next/static ./.next/static
COPY --from=build --chown=recettio:recettio /app/public ./public
USER recettio
EXPOSE 3000
# Vérifie que le site répond (utilisé par Docker pour l'état « healthy »)
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null || exit 1
CMD ["node", "server.js"]

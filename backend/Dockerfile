# ---------- Etapa 1: build (instala deps, gera o Prisma Client, compila o TS) ----------
FROM node:20-alpine AS build

# O Prisma precisa do openssl no alpine
RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build \
  # remove as devDependencies; prisma, tsx e bcryptjs ficam (são dependencies)
  && npm prune --omit=dev

# ---------- Etapa 2: imagem final ----------
FROM node:20-alpine

RUN apk add --no-cache openssl

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
# Desliga a checagem de atualização do Prisma (evita chamada de rede e poluição no log)
ENV CHECKPOINT_DISABLE=1

COPY --from=build --chown=node:node /app/package.json /app/package-lock.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma

USER node

EXPOSE 8080

# Aplica as migrations, roda o seed e sobe a API
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed && node dist/server.js"]

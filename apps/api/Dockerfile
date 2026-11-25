# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS builder
COPY nest-cli.json tsconfig.json tsconfig.build.json prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src

# Prisma 7 evaluates prisma.config.ts during client generation; provide a build-time placeholder URL.
RUN DATABASE_URL="postgresql://postgres:postgres@localhost:5432/scoutiq?schema=public" \
  npx prisma generate && \
  npm run build && \
  npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl && \
  addgroup --system --gid 1001 nodejs && \
  adduser --system --uid 1001 nestjs

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nestjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist

USER nestjs
EXPOSE 4000

CMD ["node", "dist/main.js"]

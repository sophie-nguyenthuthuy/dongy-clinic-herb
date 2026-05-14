# syntax=docker/dockerfile:1.7
# Multi-stage build for the Next.js web app.

# ---------- base ----------
FROM node:20.18-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /repo

# ---------- deps ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/web/package.json ./apps/web/
COPY packages/config/package.json ./packages/config/
COPY packages/db/package.json ./packages/db/
COPY packages/trace/package.json ./packages/trace/
COPY packages/types/package.json ./packages/types/
COPY packages/ui/package.json ./packages/ui/
RUN pnpm install --frozen-lockfile

# ---------- build ----------
FROM base AS build
COPY --from=deps /repo /repo
COPY . .
RUN pnpm --filter @dongy/db run generate
RUN pnpm --filter @dongy/web run build

# ---------- runtime ----------
FROM node:20.18-alpine AS runtime
RUN apk add --no-cache curl
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build --chown=app:app /repo/apps/web/.next ./.next
COPY --from=build --chown=app:app /repo/apps/web/public ./public
COPY --from=build --chown=app:app /repo/apps/web/package.json ./package.json
COPY --from=build --chown=app:app /repo/apps/web/next.config.mjs ./next.config.mjs
COPY --from=build --chown=app:app /repo/node_modules ./node_modules
COPY --from=build --chown=app:app /repo/packages ./packages
USER app
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD curl -fsS http://localhost:3000/api/health || exit 1
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000"]

FROM oven/bun:1.5.0-alpine AS builder

WORKDIR /api/build

COPY package.json bun.lock tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src

RUN bun install --frozen-lockfile
RUN bun run build

############################################
############################################
############################################

FROM oven/bun:1.5.0-alpine

RUN apk upgrade --no-cache

WORKDIR /api

COPY --from=builder /api/build/node_modules ./node_modules
COPY --from=builder /api/build/package.json ./
COPY --from=builder /api/build/dist ./dist

COPY drizzle.config.ts ./
COPY drizzle ./drizzle
COPY .env .env

ENTRYPOINT ["sh", "-c", "bun run db:migrate && exec bun dist/main.js"]

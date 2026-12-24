FROM oven/bun:1.5.0-alpine AS builder

WORKDIR /build

COPY package.json bun.lock tsconfig.json nuxt.config.ts .env ./
COPY public ./public
COPY app ./app

RUN bun install --frozen-lockfile
RUN bun run build

############################################
############################################
############################################

FROM oven/bun:1.5.0-alpine

RUN apk upgrade --no-cache

WORKDIR /app

COPY --from=builder /build/package.json ./
COPY --from=builder /build/.output ./.output

COPY .env .env

ENTRYPOINT ["bun", ".output/server/index.mjs"]

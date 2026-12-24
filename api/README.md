# API

Nest, Drizzle, Postgres e Socket.IO. A visão geral do projeto, as variáveis de ambiente e a produção estão no [README da raiz](../README.md).

## Instalar

```bash
cp .env.example .env    # troque o JWT_SECRET
bun install
```

## Subir

```bash
bun run dev:up          # Postgres e Redis no Docker
bun run db:migrate      # cria ou atualiza as tabelas
bun run start:dev       # API em http://localhost:3000
```

Para parar os containers:

```bash
bun run dev:down
```

## Testes

```bash
bun run test            # unitários
bun run test:e2e        # ponta a ponta, com o Postgres no ar
bun run lint
bun run format
```

## Migrations

Gerar, depois de alterar `src/database/schema.ts`:

```bash
bun run db:generate --name nome_da_mudanca
```

Aplicar as pendentes:

```bash
bun run db:migrate
```

## Build

```bash
bun run build
bun run start:prod
```

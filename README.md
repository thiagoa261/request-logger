# 📡 Request Logger

Aplicação web para inspecionar requisições HTTP em **tempo real**. Crie uma sala temporária, aponte sua integração para a URL gerada e acompanhe tudo o que ela envia.

## ✨ Funcionalidades

- **Captura completa** — Qualquer método, caminho, query, headers e body
- **Tempo real** — As requisições aparecem na tela assim que chegam
- **Resposta configurável** — Defina o status, os headers e o body que a sala devolve
- **Salas públicas ou privadas** — Acesso livre ou protegido por senha
- **Expiração automática** — Salas de 5 minutos a 5 horas, removidas com todo o histórico
- **Bodies grandes** — Até 50 MB por requisição, com download

## 🛠️ Tech Stack

| Camada   | Tecnologia                                |
| -------- | ----------------------------------------- |
| Frontend | **Nuxt 4**, Nuxt UI, TailwindCSS 4, Vue 3 |
| Backend  | **NestJS**, Drizzle, Socket.IO, JWT       |
| Banco    | **PostgreSQL**                            |
| Runtime  | **Bun**                                   |
| Deploy   | **Docker**                                |

## 📁 Estrutura do Projeto

```
request-logger/
├── api/                  # 🛠️ Backend (NestJS)
│   ├── dev/              # 🐳 Containers de desenvolvimento
│   ├── drizzle/          # 🗃️ Migrations
│   ├── src/
│   │   ├── capture/      # 📥 Captura das requisições
│   │   ├── realtime/     # 🌐 Gateway WebSocket
│   │   ├── requests/     # 📜 Histórico da sala
│   │   └── rooms/        # 🚪 Salas e resposta configurada
│   ├── test/             # 🧪 Testes de ponta a ponta
│   └── Dockerfile        # 🐳 Dockerfile da API
├── app/                  # 💻 Frontend (Nuxt 4)
│   ├── app/
│   │   ├── components/   # 🧱 Componentes
│   │   ├── composables/  # 🔌 API, sala e tempo real
│   │   ├── pages/        # 🗂️ Páginas (home + sala)
│   │   └── types/        # 🧩 Tipos
│   └── Dockerfile        # 🐳 Dockerfile do Frontend
├── docker-compose.yml    # 🔧 Orquestração Docker Compose
└── .env.example          # 🧩 Exemplo de variáveis de ambiente
```

## 🚀 Começando

### Pré-requisitos

- [Bun](https://bun.sh/) >= 1.5
- [Node.js](https://nodejs.org/) >= 24.9
- [Docker](https://www.docker.com/)

### Variáveis de Ambiente

Copie o `.env.example` de cada pasta para `.env` e ajuste os valores.

**Raiz** (`.env`):

```env
APP_PORT=3001
API_PORT=3000
```

**API** (`api/.env`):

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=request_logger
DB_PASSWORD=request_logger
DB_NAME=request_logger
JWT_SECRET="sua-chave-secreta"  # mínimo de 32 caracteres
TRUST_PROXY=loopback
MAX_BODY_BYTES=52428800
```

**App** (`app/.env`):

```env
NUXT_PUBLIC_API_BASE=http://localhost:3000
```

### Instalação Local

```bash
# API
cd api
bun install
bun run dev:up       # PostgreSQL no Docker
bun run db:migrate
bun run start:dev    # http://localhost:3000

# APP
cd app
bun install
bun run dev          # http://localhost:3001
```

### Docker

```bash
# Na raiz do projeto
docker compose up -d --build
```

O PostgreSQL não faz parte do compose: configure em `api/.env` um banco acessível pelos containers. As migrations são aplicadas ao iniciar a API.

## 📬 Exemplo de Uso

```bash
curl -X POST "http://localhost:3000/api/<id-da-sala>/webhooks/pedido" \
  -H "Content-Type: application/json" \
  -d '{"evento": "pedido.pago"}'
```

## 🔗 Endpoints

| Método          | Rota                                   | Descrição                       |
| --------------- | -------------------------------------- | ------------------------------- |
| `POST`          | `/api/rooms`                           | Cria uma sala                   |
| `GET`           | `/api/rooms/:roomId`                   | Dados da sala                   |
| `POST`          | `/api/rooms/:roomId/access`            | Acessa uma sala privada         |
| `DELETE`        | `/api/rooms/:roomId`                   | Exclui a sala                   |
| `GET`           | `/api/rooms/:roomId/response`          | Consulta a resposta configurada |
| `PUT`           | `/api/rooms/:roomId/response`          | Altera a resposta configurada   |
| `GET`           | `/api/rooms/:roomId/requests`          | Lista as requisições            |
| `GET`           | `/api/rooms/:roomId/requests/:id`      | Detalhe de uma requisição       |
| `GET`           | `/api/rooms/:roomId/requests/:id/body` | Download do body                |
| Qualquer método | `/api/:roomId/*`                       | Captura uma requisição          |

## 📡 Eventos WebSocket

| Evento             | Direção       | Descrição                 |
| ------------------ | ------------- | ------------------------- |
| `request:captured` | API → Cliente | Nova requisição capturada |
| `room:closed`      | API → Cliente | Sala expirada ou excluída |

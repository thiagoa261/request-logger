# Request Logger

Ferramenta sem login para depurar integrações HTTP. O dev cria uma sala temporária, aponta a integração para a URL dela e vê em tempo real os headers e o body que chegaram, além da resposta devolvida.

- `api/`: Nest, Drizzle, Postgres e Socket.IO
- `app/`: Nuxt e Nuxt UI

## Rodar localmente

Requisitos: Node 24 ou mais novo, Bun, pnpm e Docker.

```bash
# API em http://localhost:3333
cd api
cp .env.example .env    # troque o JWT_SECRET
bun install
bun run dev:up          # sobe Postgres e Redis
bun run db:migrate
bun run start:dev

# App em http://localhost:3000, em outro terminal
cd app
cp .env.example .env
pnpm install
pnpm dev
```

O Redis sobe junto, mas a API ainda não o usa. Ele passa a ser necessário com duas ou mais instâncias, para sincronizar o Socket.IO e o limite de requisições.

## Como funciona

| Item | Valor |
| --- | --- |
| Duração da sala | de 5 minutos a 5 horas |
| Requisições guardadas | as 500 mais recentes, somando até 500 MB de bodies |
| Body recebido | até 50 MB; o que passar é cortado e marcado como truncado |
| Resposta da sala | uma só, com status, headers e body configuráveis (até 256 KB) |
| Limites por IP | 10 salas, 5 tentativas de senha e 300 capturas por minuto |

Quem consegue abrir a sala pode configurar a resposta e excluí-la. A senha protege a visualização; o envio é livre.

Os headers `Connection`, `Content-Length`, `Content-Security-Policy`, `Keep-Alive`, `Set-Cookie`, `Trailer`, `Transfer-Encoding` e `Upgrade` não podem ser configurados na resposta. Toda resposta de captura leva `Content-Security-Policy: sandbox`, para que um HTML configurado por alguém não rode como se fosse o app.

O preflight de CORS do navegador é respondido automaticamente e não aparece no histórico. Um `OPTIONS` comum aparece.

A tabela `audit_logs` guarda método, caminho sem query, IP e horário de cada captura por 30 dias, mesmo depois que a sala é apagada.

## Variáveis de ambiente

| API | Padrão | Uso |
| --- | --- | --- |
| `PORT` | `3333` | Porta HTTP |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `DB_PORT=5432` | Conexão com o Postgres |
| `JWT_SECRET` | obrigatória | Assina o acesso às salas privadas (mínimo de 32 caracteres) |
| `TRUST_PROXY` | `loopback` | Endereço do proxy confiável |
| `MAX_BODY_BYTES` | `52428800` | Tamanho máximo guardado de cada body |

| App | Padrão | Uso |
| --- | --- | --- |
| `NUXT_PUBLIC_API_BASE` | vazio | Endereço da API; vazio quando está no mesmo domínio |

## Testes

```bash
cd api
bun run test        # unitários
bun run test:e2e    # usa o banco request_logger_test do Postgres local
```

A suíte e2e inclui o teste de contrato: valida as respostas reais da API com os schemas que o app usa, em `app/app/types/api.ts`.

## Produção

- No mesmo domínio, encaminhe `/api` para a API, com upgrade de WebSocket, e o restante para o app.
- Configure `TRUST_PROXY` com o endereço do proxy. Sem isso, o limite por IP trata todos os usuários como um só.
- Deixe o limite de body do proxy acima de 50 MB (60 MB, por exemplo). Senão ele recusa a requisição antes de ela ser registrada.
- O histórico mostra os headers como chegaram à API, incluindo os que o proxy acrescentar.

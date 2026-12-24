<script setup lang="ts">
import type { HeaderPair } from '~/types/api'

const exampleHeaders: HeaderPair[] = [
  ['Host', 'api.loja.com.br'],
  ['Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9'],
  ['Content-Type', 'application/json'],
  ['X-Correlation-Id', '7f3a91c2']
]
const exampleBody = `{
  "pedido": 48213,
  "status": "pago",
  "valor": 189.9
}`
</script>

<template>
  <div class="min-h-dvh flex flex-col">
    <header class="h-12 border-b border-default">
      <UContainer class="h-full flex items-center justify-between">
        <AppLogo />
        <UColorModeButton />
      </UContainer>
    </header>

    <main class="flex-1">
      <UContainer class="py-8 lg:py-14 grid gap-8 lg:gap-12 items-start lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <section>
          <h1 class="text-2xl font-medium text-highlighted text-balance">
            Crie uma sala para receber requisições
          </h1>
          <p class="mt-2 mb-6 text-sm text-muted">
            Aponte sua integração para a URL da sala e veja, na hora, exatamente o que ela enviou.
          </p>
          <div class="rounded-lg border border-default bg-default p-5">
            <RoomCreateForm />
          </div>
        </section>

        <section
          aria-labelledby="exemplo"
          class="rounded-lg border border-default bg-default"
          data-ui
        >
          <h2
            id="exemplo"
            class="px-5 py-3 border-b border-default text-sm text-muted"
          >
            Exemplo do que aparece na sala
          </h2>
          <div class="px-5 py-4 flex items-baseline gap-3 border-b border-default">
            <span class="font-mono text-sm font-medium text-highlighted">POST</span>
            <span class="min-w-0 truncate font-mono text-sm text-highlighted">/webhooks/pagamento</span>
            <span class="ms-auto text-sm tabular-nums text-muted">14:32:07</span>
          </div>
          <div class="px-5 py-4 flex flex-col gap-5">
            <div>
              <h3 class="mb-1 text-sm font-medium text-highlighted">
                Headers recebidos
              </h3>
              <HeadersTable :headers="exampleHeaders" />
            </div>
            <div>
              <h3 class="mb-2 text-sm font-medium text-highlighted">
                Body recebido
              </h3>
              <pre class="rounded-md bg-muted p-3 font-mono text-[13px] leading-5 text-highlighted overflow-x-auto">{{ exampleBody }}</pre>
            </div>
            <div>
              <h3 class="mb-2 text-sm font-medium text-highlighted">
                Resposta que você configurou
              </h3>
              <p class="rounded-md bg-muted p-3 font-mono text-[13px] leading-5 text-highlighted">
                200 {"ok":true}
              </p>
            </div>
          </div>
        </section>
      </UContainer>
    </main>

    <footer class="border-t border-default">
      <UContainer class="py-4">
        <p class="text-xs text-muted max-w-prose">
          Para evitar abuso, registramos método, URL, IP e horário das requisições recebidas por 30 dias. Headers e bodies são apagados com a sala.
        </p>
      </UContainer>
    </footer>
  </div>
</template>

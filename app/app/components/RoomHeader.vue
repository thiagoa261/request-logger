<script setup lang="ts">
import type { RoomView } from '~/types/api'

const props = defineProps<{ room: RoomView, isConnected: boolean }>()
const emit = defineEmits<{ expired: [] }>()

const captureUrl = useCaptureUrl()(props.room.id)
const now = ref(Date.now())
const remaining = computed(() => Date.parse(props.room.expiresAt) - now.value)
let ticks = 0

const timer = setInterval(() => {
  now.value = Date.now()
  if (remaining.value <= 0 && ticks++ % 5 === 0) emit('expired')
}, 1000)
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <header class="border-b border-default">
    <div class="flex h-12 items-center gap-3 px-4 lg:px-6">
      <NuxtLink
        to="/"
        aria-label="Request Logger, criar outra sala"
        class="flex"
      >
        <AppLogo />
      </NuxtLink>
      <p
        role="status"
        class="ms-auto text-sm text-muted"
      >
        {{ isConnected ? 'Ao vivo' : 'Reconectando' }}
      </p>
      <p class="text-sm text-muted whitespace-nowrap">
        <span class="hidden sm:inline">Expira em </span>
        <time
          class="tabular-nums text-highlighted"
          :datetime="room.expiresAt"
        >{{ formatRemaining(remaining) }}</time>
      </p>
      <UColorModeButton />
    </div>

    <div class="flex flex-col gap-3 px-4 pb-4 pt-1 lg:flex-row lg:items-end lg:px-6">
      <div class="min-w-0 flex-1">
        <div class="mb-1.5 flex flex-wrap items-baseline gap-x-3">
          <h1 class="text-base font-medium text-highlighted">
            URL de captura
          </h1>
          <p class="text-sm text-muted">
            <template v-if="room.isPrivate">
              Sala privada
            </template>
            <template v-else>
              Sala pública. Evite enviar credenciais reais.
            </template>
          </p>
        </div>
        <div class="flex max-w-3xl items-center gap-2 rounded-md border border-accented bg-default ps-3 pe-1">
          <code class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-2 [scrollbar-width:none] font-mono text-sm text-highlighted">{{ captureUrl }}</code>
          <CopyButton
            :text="captureUrl"
            label="Copiar URL"
          />
        </div>
      </div>
      <div class="flex gap-2">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

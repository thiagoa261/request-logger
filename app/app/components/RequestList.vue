<script setup lang="ts">
import type { RequestSummary } from '~/types/api'

const props = defineProps<{
  requests: RequestSummary[]
  selectedId?: number
  openedIds: Set<number>
}>()
defineEmits<{ select: [id: number] }>()

const ALL_METHODS = 'Todos'
const search = ref('')
const method = ref(ALL_METHODS)

const methods = computed(() => [
  ALL_METHODS,
  ...new Set(props.requests.map(request => request.method))
])
const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return props.requests.filter(request =>
    (method.value === ALL_METHODS || request.method === method.value)
    && request.url.toLowerCase().includes(term)
  )
})
</script>

<template>
  <section
    aria-label="Histórico de requisições"
    class="flex min-h-0 flex-col"
  >
    <div class="border-b border-default px-4 py-3">
      <h2 class="mb-2 text-sm font-medium text-highlighted">
        Requisições
        <span class="font-normal text-muted tabular-nums">{{ filtered.length === requests.length ? requests.length : `${filtered.length} de ${requests.length}` }}</span>
      </h2>
      <div class="flex gap-2">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="Filtrar por caminho"
          aria-label="Filtrar por caminho"
          class="min-w-0 flex-1"
        />
        <USelect
          v-model="method"
          :items="methods"
          aria-label="Filtrar por método"
          class="w-28"
        />
      </div>
    </div>

    <p
      v-if="!filtered.length"
      class="px-4 py-6 text-sm text-muted"
    >
      Nenhuma requisição corresponde ao filtro.
    </p>
    <ul
      v-else
      class="relative min-h-0 flex-1 overflow-y-auto"
    >
      <li
        v-for="request in filtered"
        :key="request.id"
        class="border-b border-muted"
      >
        <button
          type="button"
          :aria-current="request.id === selectedId"
          class="grid w-full cursor-pointer grid-cols-[0.5rem_minmax(0,1fr)_auto] items-center gap-x-2.5 px-4 py-2.5 text-start hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-inverted aria-[current=true]:bg-elevated"
          @click="$emit('select', request.id)"
        >
          <span
            class="size-2 rounded-full"
            :class="openedIds.has(request.id) ? 'bg-transparent' : 'bg-info'"
          >
            <span
              v-if="!openedIds.has(request.id)"
              class="sr-only"
            >Não aberta</span>
          </span>
          <span class="truncate font-mono text-[13px] text-highlighted">
            <span class="font-medium">{{ request.method }}</span> {{ request.url }}
          </span>
          <time
            :datetime="request.receivedAt"
            class="text-[13px] tabular-nums text-highlighted"
          >{{ formatTime(request.receivedAt) }}</time>
          <span class="col-start-2 text-xs text-muted tabular-nums">{{ formatSize(request.sizeBytes) }}</span>
          <span class="text-end text-xs tabular-nums text-muted">
            respondeu
            <span :class="request.responseStatus >= 400 ? 'font-medium text-error' : 'text-highlighted'">{{ request.responseStatus }}</span>
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>

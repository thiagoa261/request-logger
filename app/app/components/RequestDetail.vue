<script setup lang="ts">
import type { BodyView, RequestDetail } from '~/types/api'

const props = defineProps<{ roomId: string, requestId: number, accessToken?: string }>()
defineEmits<{ back: [] }>()

const api = useApi()
const download = useApiDownload()
const toast = useToast()
const detail = shallowRef<RequestDetail>()
const failure = ref('')
const isDownloading = ref(false)
const tab = ref('request')
const tabs = [
  { label: 'Requisição', value: 'request', slot: 'request' as const },
  { label: 'Resposta', value: 'response', slot: 'response' as const }
]
const path = computed(() => `/api/rooms/${props.roomId}/requests/${props.requestId}`)

async function load() {
  const requestedPath = path.value
  detail.value = undefined
  failure.value = ''
  try {
    const loaded = await api<RequestDetail>(requestedPath, { accessToken: props.accessToken })
    if (requestedPath === path.value) detail.value = loaded
  } catch (error) {
    if (requestedPath === path.value) failure.value = (error as Error).message
  }
}
watch(path, load, { immediate: true })

async function downloadBody() {
  isDownloading.value = true
  try {
    await download(`${path.value}/body`, `requisicao-${props.requestId}`, props.accessToken)
  } catch (error) {
    toast.add({ title: 'Não foi possível baixar', description: (error as Error).message, color: 'error' })
  } finally {
    isDownloading.value = false
  }
}

const responseBody = computed<BodyView>(() => {
  const content = detail.value?.response.body ?? ''
  return {
    encoding: 'utf8',
    content,
    sizeBytes: new Blob([content]).size,
    partial: false,
    truncated: false
  }
})
</script>

<template>
  <article class="flex min-h-0 flex-col">
    <UButton
      class="m-2 self-start lg:hidden"
      icon="i-lucide-arrow-left"
      label="Histórico"
      color="neutral"
      variant="ghost"
      @click="$emit('back')"
    />
    <div
      v-if="failure"
      role="alert"
      class="flex flex-wrap items-center gap-3 p-6 text-sm text-toned"
    >
      <p>Não foi possível abrir a requisição. {{ failure }}</p>
      <UButton
        label="Tentar de novo"
        color="neutral"
        variant="outline"
        size="sm"
        @click="load"
      />
    </div>
    <p
      v-else-if="!detail"
      class="p-6 text-sm text-muted"
    >
      Carregando requisição
    </p>
    <div
      v-else
      class="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 lg:px-6"
    >
      <h2 class="font-mono text-base text-highlighted break-all">
        <span class="font-medium">{{ detail.method }}</span> {{ detail.url }}
      </h2>
      <p class="mt-1 mb-4 text-sm tabular-nums text-muted">
        {{ formatDateTime(detail.receivedAt) }} · IP {{ detail.ip }}
      </p>
      <UTabs
        v-model="tab"
        :items="tabs"
        variant="link"
        color="neutral"
        :ui="{ content: 'pt-4' }"
      >
        <template #request>
          <MessagePanel
            :key="detail.id"
            name="requisição"
            :headers="detail.headers"
            :body="detail.body"
            empty-body="A requisição chegou sem body."
            :downloading="isDownloading"
            @download="downloadBody"
          />
        </template>
        <template #response>
          <p class="mb-5 text-sm text-muted">
            Status <span
              class="font-medium tabular-nums"
              :class="detail.response.status >= 400 ? 'text-error' : 'text-highlighted'"
            >{{ detail.response.status }}</span>
          </p>
          <MessagePanel
            :key="detail.id"
            name="resposta"
            :headers="detail.response.headers"
            :body="responseBody"
            empty-body="A resposta foi enviada sem body."
          />
        </template>
      </UTabs>
    </div>
  </article>
</template>

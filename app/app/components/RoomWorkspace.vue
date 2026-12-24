<script setup lang="ts">
import type { RoomResponse, RoomView } from '~/types/api'

const props = defineProps<{ room: RoomView, accessToken?: string }>()
const emit = defineEmits<{ closed: [], suspect: [] }>()

const captureUrl = useCaptureUrl()(props.room.id)
const curl = `curl -X POST "${captureUrl}/teste" -H "Content-Type: application/json" -d "{\\"pedido\\": 1}"`
const selectedId = ref<number>()
const openedIds = ref(new Set<number>())

const { requests, isLoaded, isConnected, failure, refresh } = useRoomRequests({
  roomId: props.room.id,
  accessToken: props.accessToken,
  onClosed: () => emit('closed'),
  onRejected: () => emit('suspect')
})

const api = useApi()
const response = shallowRef<RoomResponse>()
const isEditingResponse = ref(false)

async function loadResponse() {
  try {
    response.value = await api<RoomResponse>(`/api/rooms/${props.room.id}/response`, {
      accessToken: props.accessToken
    })
  } catch {
    response.value = undefined
  }
}
watch(isConnected, connected => connected && loadResponse())

function select(id: number) {
  selectedId.value = id
  openedIds.value.add(id)
}
</script>

<template>
  <div class="flex h-dvh flex-col">
    <RoomHeader
      :room="room"
      :is-connected="isConnected"
      @expired="emit('suspect')"
    >
      <template #actions>
        <UButton
          label="Configurar resposta"
          icon="i-lucide-reply"
          color="neutral"
          variant="outline"
          @click="isEditingResponse = true"
        />
        <RoomDeleteButton
          :room-id="room.id"
          :access-token="accessToken"
        />
      </template>
    </RoomHeader>

    <div
      v-if="failure && isLoaded"
      role="alert"
      class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-default bg-muted px-4 py-2 text-sm text-highlighted lg:px-6"
    >
      <p>O histórico pode estar incompleto. {{ failure }}</p>
      <UButton
        label="Tentar de novo"
        color="neutral"
        variant="outline"
        size="sm"
        @click="refresh"
      />
    </div>

    <main
      v-if="requests.length"
      class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] bg-default lg:grid-cols-[24rem_minmax(0,1fr)]"
    >
      <RequestList
        :requests="requests"
        :selected-id="selectedId"
        :opened-ids="openedIds"
        class="lg:border-e lg:border-default"
        :class="{ 'max-lg:hidden': selectedId }"
        @select="select"
      />
      <RequestDetail
        v-if="selectedId"
        :room-id="room.id"
        :request-id="selectedId"
        :access-token="accessToken"
        @back="selectedId = undefined"
      />
      <div
        v-else
        class="flex flex-col gap-6 p-6 max-lg:hidden"
      >
        <p class="text-sm text-muted">
          Escolha uma requisição para ver os headers e o body.
        </p>
        <RoomResponseSummary
          v-if="response"
          :response="response"
        />
      </div>
    </main>

    <main
      v-else
      class="flex-1 bg-default px-4 py-8 lg:px-6"
    >
      <div
        v-if="isLoaded"
        class="max-w-3xl"
      >
        <h2 class="text-base font-medium text-highlighted">
          Aguardando a primeira requisição
        </h2>
        <p class="mt-1 mb-4 text-sm text-muted">
          Envie qualquer método para a URL de captura, com o caminho e a query que quiser. Ela aparece aqui na hora.
        </p>
        <div class="flex items-start gap-2 rounded-md border border-default bg-muted p-1 ps-3">
          <pre class="min-w-0 flex-1 whitespace-pre-wrap break-all py-1.5 font-mono text-[13px] leading-5 text-highlighted">{{ curl }}</pre>
          <CopyButton
            :text="curl"
            label="Copiar curl"
          />
        </div>
        <RoomResponseSummary
          v-if="response"
          :response="response"
          class="mt-8"
        />
      </div>
      <div
        v-else
        role="status"
        class="flex flex-col items-start gap-3 text-sm text-muted"
      >
        <p>{{ failure || 'Carregando requisições' }}</p>
        <UButton
          v-if="failure && isConnected"
          label="Tentar de novo"
          color="neutral"
          variant="outline"
          @click="refresh"
        />
      </div>
    </main>

    <RoomResponseForm
      v-model:open="isEditingResponse"
      :room-id="room.id"
      :access-token="accessToken"
      @loaded="response = $event"
      @saved="response = $event"
    />
  </div>
</template>

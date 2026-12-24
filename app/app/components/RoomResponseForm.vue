<script setup lang="ts">
import type { RoomResponse } from '~/types/api'

const props = defineProps<{
  roomId: string
  accessToken?: string
}>()
const emit = defineEmits<{ loaded: [response: RoomResponse], saved: [response: RoomResponse] }>()
const isOpen = defineModel<boolean>('open', { required: true })

const SHORTCUTS = [200, 201, 400, 401, 404, 500]
const api = useApi()
const toast = useToast()
const status = ref(200)
const headers = ref<{ key: number, name: string, value: string }[]>([])
const body = ref('')
const errors = ref<string[]>([])
const isSaving = ref(false)
const isReady = ref(false)
const loadFailure = ref('')
let loading = 0
let nextKey = 0

const addHeader = (name = '', value = '') =>
  headers.value.push({ key: nextKey++, name, value })

async function load() {
  const current = ++loading
  isReady.value = false
  loadFailure.value = ''
  errors.value = []
  try {
    const response = await api<RoomResponse>(`/api/rooms/${props.roomId}/response`, {
      accessToken: props.accessToken
    })
    if (current !== loading) return
    status.value = response.status
    headers.value = []
    response.headers.forEach(([name, value]) => addHeader(name, value))
    body.value = response.body
    isReady.value = true
    emit('loaded', response)
  } catch (error) {
    if (current === loading) loadFailure.value = (error as Error).message
  }
}
watch(isOpen, open => open && load(), { immediate: true })

const language = computed(() => {
  const contentType = headers.value.find(({ name }) => name.toLowerCase() === 'content-type')?.value
  return formatBody(body.value, contentType).language
})

async function save() {
  isSaving.value = true
  errors.value = []
  try {
    const saved = await api<RoomResponse>(`/api/rooms/${props.roomId}/response`, {
      method: 'PUT',
      accessToken: props.accessToken,
      body: {
        status: status.value,
        headers: headers.value
          .filter(({ name, value }) => name || value)
          .map(({ name, value }) => [name.trim(), value.trim()]),
        body: body.value
      }
    })
    emit('saved', saved)
    isOpen.value = false
    toast.add({ title: 'Resposta atualizada', description: 'Vale para as próximas requisições.' })
  } catch (error) {
    const { message, details } = error as ApiError
    errors.value = details.length ? details : [message]
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <USlideover
    v-model:open="isOpen"
    title="Configurar resposta"
    description="A sala devolve esta resposta para toda requisição que chegar."
    :ui="{ content: 'sm:max-w-xl', footer: 'justify-end' }"
  >
    <template #body>
      <div
        v-if="!isReady"
        role="status"
        class="flex flex-col items-start gap-3 text-sm text-muted"
      >
        <p>{{ loadFailure || 'Carregando a resposta atual' }}</p>
        <UButton
          v-if="loadFailure"
          label="Tentar de novo"
          color="neutral"
          variant="outline"
          @click="load"
        />
      </div>
      <form
        v-else
        id="room-response"
        class="flex flex-col gap-6"
        @submit.prevent="save"
      >
        <UFormField
          label="Status"
          help="De 200 a 599."
        >
          <div class="flex flex-wrap items-center gap-2">
            <UInputNumber
              v-model="status"
              :min="200"
              :max="599"
              :format-options="{ useGrouping: false }"
              class="w-32"
            />
            <UButton
              v-for="shortcut in SHORTCUTS"
              :key="shortcut"
              :label="String(shortcut)"
              :aria-pressed="status === shortcut"
              color="neutral"
              :variant="status === shortcut ? 'solid' : 'outline'"
              size="sm"
              class="tabular-nums"
              @click="status = shortcut"
            />
          </div>
        </UFormField>

        <fieldset class="flex flex-col gap-2">
          <legend class="mb-2 text-sm font-medium text-default">
            Headers
          </legend>
          <div
            v-for="(header, index) in headers"
            :key="header.key"
            class="flex gap-2"
          >
            <UInput
              v-model="header.name"
              placeholder="Nome"
              :aria-label="`Nome do header ${index + 1}`"
              class="min-w-0 flex-1"
            />
            <UInput
              v-model="header.value"
              placeholder="Valor"
              :aria-label="`Valor do header ${index + 1}`"
              class="min-w-0 flex-1"
            />
            <UButton
              icon="i-lucide-x"
              :aria-label="`Remover header ${index + 1}`"
              color="neutral"
              variant="ghost"
              @click="headers.splice(index, 1)"
            />
          </div>
          <UButton
            label="Adicionar header"
            icon="i-lucide-plus"
            color="neutral"
            variant="outline"
            size="sm"
            class="self-start"
            @click="addHeader()"
          />
        </fieldset>

        <div>
          <p class="mb-2 text-sm font-medium text-default">
            Body
          </p>
          <CodeEditor
            v-model="body"
            :language="language"
            label="Body da resposta"
            class="h-72"
          />
        </div>

        <ul
          v-if="errors.length"
          role="alert"
          class="flex flex-col gap-1 text-sm text-error"
        >
          <li
            v-for="error in errors"
            :key="error"
          >
            {{ error }}
          </li>
        </ul>
      </form>
    </template>
    <template #footer>
      <UButton
        label="Cancelar"
        color="neutral"
        variant="outline"
        @click="isOpen = false"
      />
      <UButton
        type="submit"
        form="room-response"
        label="Salvar resposta"
        :loading="isSaving"
        :disabled="!isReady"
      />
    </template>
  </USlideover>
</template>

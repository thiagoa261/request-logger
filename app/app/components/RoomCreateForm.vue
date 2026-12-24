<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { CreatedRoom } from '~/types/api'

const schema = z.object({
  durationMinutes: z.number(),
  isPrivate: z.boolean(),
  password: z.string()
}).superRefine(({ isPrivate, password }, context) => {
  if (isPrivate && (password.length < 4 || password.length > 72)) {
    context.addIssue({
      code: 'custom',
      path: ['password'],
      message: 'A senha precisa ter de 4 a 72 caracteres'
    })
  }
})
type Schema = z.output<typeof schema>

const durations = [
  { label: '15 minutos', value: 15 },
  { label: '30 minutos', value: 30 },
  { label: '1 hora', value: 60 },
  { label: '2 horas', value: 120 },
  { label: '5 horas', value: 300 }
]

const api = useApi()
const tokens = useRoomTokens()
const state = reactive<Schema>({ durationMinutes: 60, isPrivate: false, password: '' })
const errorMessage = ref<string>()

async function submit({ data }: FormSubmitEvent<Schema>) {
  errorMessage.value = undefined
  try {
    const { room, accessToken } = await api<CreatedRoom>('/api/rooms', {
      method: 'POST',
      body: {
        durationMinutes: data.durationMinutes,
        password: data.isPrivate ? data.password : undefined
      }
    })
    if (accessToken) tokens.value[room.id] = accessToken
    await navigateTo(`/${room.id}`)
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}
</script>

<template>
  <UForm
    :schema="schema"
    :state="state"
    class="flex flex-col gap-5"
    @submit="submit"
  >
    <UFormField
      label="Duração da sala"
      name="durationMinutes"
      help="Ao fim do prazo, a sala e as requisições são apagadas."
    >
      <USelect
        v-model="state.durationMinutes"
        :items="durations"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <USwitch
      v-model="state.isPrivate"
      label="Sala privada"
      description="Pede uma senha para ver as requisições. O envio continua livre."
    />

    <UFormField
      v-if="state.isPrivate"
      label="Senha"
      name="password"
      help="De 4 a 72 caracteres. Será pedida de novo a cada recarga da página."
    >
      <UInput
        v-model="state.password"
        type="password"
        autocomplete="new-password"
        size="lg"
        class="w-full"
        autofocus
      />
    </UFormField>
    <UAlert
      v-else
      color="neutral"
      variant="subtle"
      icon="i-lucide-eye"
      description="Qualquer pessoa com o link vê tudo o que chegar, inclusive tokens e senhas. Se for enviar credenciais, use uma sala privada."
    />

    <UAlert
      v-if="errorMessage"
      role="alert"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="errorMessage"
    />

    <UButton
      type="submit"
      label="Criar sala"
      size="lg"
      block
      loading-auto
    />
  </UForm>
</template>

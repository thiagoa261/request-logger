<script setup lang="ts">
const props = defineProps<{ roomId: string, accessToken?: string }>()

const api = useApi()
const tokens = useRoomTokens()
const isOpen = ref(false)
const isDeleting = ref(false)
const errorMessage = ref<string>()

async function remove() {
  isDeleting.value = true
  errorMessage.value = undefined
  try {
    await api<null>(`/api/rooms/${props.roomId}`, {
      method: 'DELETE',
      accessToken: props.accessToken
    })
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) {
      errorMessage.value = (error as Error).message
      isDeleting.value = false
      return
    }
  }
  Reflect.deleteProperty(tokens.value, props.roomId)
  await navigateTo('/')
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    title="Excluir esta sala?"
    description="As requisições desta sala serão apagadas, com headers e bodies. O registro de uso (método, URL, IP e horário) fica por 30 dias."
    :ui="{ footer: 'justify-end' }"
  >
    <UButton
      label="Excluir sala"
      color="error"
      variant="outline"
    />

    <template
      v-if="errorMessage"
      #body
    >
      <p
        role="alert"
        class="text-sm text-error"
      >
        {{ errorMessage }}
      </p>
    </template>
    <template #footer>
      <UButton
        label="Cancelar"
        color="neutral"
        variant="outline"
        @click="isOpen = false"
      />
      <UButton
        label="Excluir sala"
        color="error"
        :loading="isDeleting"
        @click="remove"
      />
    </template>
  </UModal>
</template>

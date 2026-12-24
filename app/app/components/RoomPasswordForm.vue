<script setup lang="ts">
const props = defineProps<{ unlock: (password: string) => Promise<void> }>()
const state = reactive({ password: '' })
const errorMessage = ref<string>()

async function submit() {
  errorMessage.value = undefined
  try {
    await props.unlock(state.password)
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}
</script>

<template>
  <section class="w-full max-w-sm rounded-lg border border-default bg-default p-6">
    <h1 class="text-xl font-medium text-highlighted">
      Sala privada
    </h1>
    <p class="mt-1 mb-5 text-sm text-muted">
      Informe a senha para ver as requisições desta sala.
    </p>
    <UForm
      :state="state"
      class="flex flex-col gap-4"
      @submit="submit"
    >
      <UFormField
        label="Senha"
        name="password"
        :error="errorMessage"
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="current-password"
          size="lg"
          class="w-full"
          required
          autofocus
        />
      </UFormField>
      <UButton
        type="submit"
        label="Entrar na sala"
        size="lg"
        block
        loading-auto
      />
    </UForm>
  </section>
</template>

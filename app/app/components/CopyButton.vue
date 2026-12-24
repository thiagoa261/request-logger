<script setup lang="ts">
const props = defineProps<{ text: string, label?: string }>()
const toast = useToast()
const copied = ref(false)

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    toast.add({
      title: 'Não foi possível copiar',
      description: 'O navegador só permite copiar em páginas seguras (HTTPS ou localhost).',
      color: 'error'
    })
  }
}
</script>

<template>
  <UButton
    color="neutral"
    variant="ghost"
    size="sm"
    :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
    :label="copied ? 'Copiado' : (label ?? 'Copiar')"
    @click="copy"
  />
</template>

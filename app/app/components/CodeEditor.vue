<script setup lang="ts">
const props = withDefaults(defineProps<{
  language?: string
  readonly?: boolean
  label?: string
}>(), { language: 'plaintext', readonly: false, label: 'Body' })
const text = defineModel<string>({ required: true })

const colorMode = useColorMode()
const options = computed(() => ({
  readOnly: props.readonly,
  domReadOnly: props.readonly,
  ariaLabel: props.label,
  theme: colorMode.value === 'dark' ? 'vs-dark' : 'vs',
  fontFamily: 'Geist Mono, monospace',
  fontSize: 13,
  lineHeight: 20,
  minimap: { enabled: false },
  wordWrap: 'on' as const,
  scrollBeyondLastLine: false,
  renderLineHighlight: props.readonly ? 'none' as const : 'line' as const,
  padding: { top: 12, bottom: 12 },
  // Permite rolar a página quando o editor chega ao fim.
  scrollbar: { alwaysConsumeMouseWheel: false }
}))
</script>

<template>
  <div class="overflow-hidden rounded-md border border-default">
    <Suspense>
      <LazyMonacoEditor
        v-model="text"
        :lang="language"
        :options="options"
        class="size-full"
      />
      <template #fallback>
        <p class="p-3 text-sm text-muted">
          Abrindo o editor
        </p>
      </template>
    </Suspense>
  </div>
</template>

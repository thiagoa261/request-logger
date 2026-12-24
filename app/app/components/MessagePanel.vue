<script setup lang="ts">
import type { BodyView, HeaderPair } from '~/types/api'

const props = withDefaults(defineProps<{
  name: string
  headers: HeaderPair[]
  body: BodyView
  emptyBody?: string
  downloading?: boolean
}>(), { emptyBody: 'Sem body.', downloading: false })
defineEmits<{ download: [] }>()

const views = [
  { label: 'Formatado', value: 'formatted' },
  { label: 'Original', value: 'original' }
]
const view = ref('formatted')

const contentType = computed(() =>
  props.headers.find(([name]) => name.toLowerCase() === 'content-type')?.[1]
)
const formatted = computed(() => formatBody(props.body.content, contentType.value))
const text = computed(() =>
  view.value === 'formatted' ? formatted.value.text : props.body.content
)
const headersText = computed(() =>
  props.headers.map(([name, value]) => `${name}: ${value}`).join('\n')
)
const editorHeight = computed(() => {
  const lines = text.value.split('\n', 26).length
  const wrapped = Math.ceil(Math.min(text.value.length, 2600) / 100)
  return `${Math.min(Math.max(lines, wrapped, 3), 26) * 20 + 26}px`
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <section>
      <div class="mb-1 flex items-center justify-between gap-3">
        <h3 class="text-sm font-medium text-highlighted">
          Headers <span class="font-normal text-muted tabular-nums">{{ headers.length }}</span>
        </h3>
        <CopyButton
          v-if="headers.length"
          :text="headersText"
        />
      </div>
      <HeadersTable :headers="headers" />
    </section>

    <section>
      <div class="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 class="text-sm font-medium text-highlighted">
          Body <span class="font-normal text-muted tabular-nums">{{ formatSize(body.sizeBytes) }}</span>
        </h3>
        <div
          v-if="body.sizeBytes && body.encoding === 'utf8'"
          class="flex items-center gap-1"
        >
          <UTabs
            v-if="formatted.formatted"
            v-model="view"
            :items="views"
            :content="false"
            color="neutral"
            size="xs"
          />
          <CopyButton :text="text" />
        </div>
      </div>

      <div
        v-if="body.truncated || body.partial"
        class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-toned"
      >
        <p v-if="body.truncated">
          O body passou do limite guardado: o final foi cortado.
        </p>
        <p v-if="body.partial">
          Mostrando os primeiros 5 MB de {{ formatSize(body.sizeBytes) }}.
        </p>
        <UButton
          v-if="body.partial"
          :label="body.truncated ? 'Baixar o que foi guardado' : 'Baixar completo'"
          icon="i-lucide-download"
          color="neutral"
          variant="outline"
          size="xs"
          :loading="downloading"
          @click="$emit('download')"
        />
      </div>

      <p
        v-if="!body.sizeBytes"
        class="text-sm text-muted"
      >
        {{ emptyBody }}
      </p>
      <div
        v-else-if="body.encoding === 'base64'"
        class="flex flex-wrap items-center gap-3 rounded-md border border-default p-4 text-sm text-toned"
      >
        <p>Conteúdo binário, não exibido como texto.</p>
        <UButton
          v-if="!body.partial"
          label="Baixar"
          icon="i-lucide-download"
          color="neutral"
          variant="outline"
          size="xs"
          :loading="downloading"
          @click="$emit('download')"
        />
      </div>
      <CodeEditor
        v-else
        :model-value="text"
        :language="formatted.language"
        :label="`Body: ${name}`"
        :style="{ height: editorHeight }"
        readonly
      />
    </section>
  </div>
</template>

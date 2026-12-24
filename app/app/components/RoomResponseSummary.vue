<script setup lang="ts">
import type { RoomResponse } from '~/types/api'

const props = defineProps<{ response: RoomResponse }>()
const headers = computed(() =>
  props.response.headers.map(([name, value]) => `${name}: ${value}`).join('\n')
)
</script>

<template>
  <section class="max-w-3xl">
    <h2 class="text-sm font-medium text-highlighted">
      O que esta sala responde
    </h2>
    <div class="mt-2 max-h-72 overflow-y-auto rounded-md border border-default p-3 font-mono text-[13px] leading-5">
      <p
        class="font-medium"
        :class="response.status >= 400 ? 'text-error' : 'text-highlighted'"
      >
        {{ response.status }}
      </p>
      <pre
        v-if="headers"
        class="whitespace-pre-wrap break-all text-muted"
      >{{ headers }}</pre>
      <pre
        v-if="response.body"
        class="mt-3 whitespace-pre-wrap break-all text-highlighted"
      >{{ response.body }}</pre>
    </div>
  </section>
</template>

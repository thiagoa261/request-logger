<script setup lang="ts">
import type { HeaderPair } from '~/types/api'

defineProps<{ headers: HeaderPair[] }>()
</script>

<template>
  <p
    v-if="!headers.length"
    class="text-sm text-muted"
  >
    Nenhum header.
  </p>
  <dl
    v-else
    class="text-[13px] leading-5"
  >
    <div
      v-for="([name, value], index) in headers"
      :key="index"
      class="grid gap-x-4 py-1.5 border-b border-muted last:border-0 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]"
    >
      <dt class="text-muted break-words">
        {{ name }}
      </dt>
      <dd class="font-mono text-highlighted break-all">
        {{ value }}
      </dd>
    </div>
  </dl>
</template>

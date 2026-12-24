<script setup lang="ts">
import { pt_br } from '@nuxt/ui/locale'

useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' }
  ],
  htmlAttrs: {
    lang: 'pt-BR'
  }
})

useSeoMeta({
  title: 'Request Logger',
  description: 'Crie uma sala temporária, aponte sua integração para ela e veja em tempo real cada requisição que chega.'
})
</script>

<template>
  <UApp :locale="pt_br">
    <NuxtPage />
  </UApp>
</template>

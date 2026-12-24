<script setup lang="ts">
const roomId = String(useRoute().params.roomId)
const { state, room, failure, accessToken, load, unlock, close, closeIfGone } = useRoom(roomId)

load()
</script>

<template>
  <RoomWorkspace
    v-if="state === 'open' && room"
    :room="room"
    :access-token="accessToken"
    @closed="close"
    @suspect="closeIfGone"
  />
  <div
    v-else
    class="flex min-h-dvh flex-col"
  >
    <header class="flex h-12 items-center justify-between border-b border-default px-4 lg:px-6">
      <NuxtLink
        to="/"
        class="flex"
      >
        <AppLogo />
      </NuxtLink>
      <UColorModeButton />
    </header>
    <main class="flex flex-1 justify-center px-4 pt-[14vh]">
      <p
        v-if="state === 'loading'"
        role="status"
        class="text-sm text-muted"
      >
        Abrindo a sala
      </p>
      <RoomPasswordForm
        v-else-if="state === 'locked'"
        :unlock="unlock"
      />
      <section
        v-else-if="state === 'closed'"
        class="w-full max-w-sm"
      >
        <h1 class="text-xl font-medium text-highlighted">
          Esta sala expirou ou foi excluída
        </h1>
        <p class="mt-1 mb-5 text-sm text-muted">
          Os headers e bodies recebidos foram apagados. Crie outra sala para continuar testando.
        </p>
        <UButton
          to="/"
          label="Criar outra sala"
          size="lg"
        />
      </section>
      <section
        v-else
        role="alert"
        class="w-full max-w-sm"
      >
        <h1 class="text-xl font-medium text-highlighted">
          Não foi possível abrir a sala
        </h1>
        <p class="mt-1 mb-5 text-sm text-muted">
          {{ failure }}
        </p>
        <UButton
          label="Tentar de novo"
          size="lg"
          @click="load"
        />
      </section>
    </main>
  </div>
</template>

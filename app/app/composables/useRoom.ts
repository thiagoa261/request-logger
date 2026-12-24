import type { RoomAccess, RoomView } from '~/types/api'

export type RoomState = 'loading' | 'locked' | 'open' | 'closed' | 'failed'

export function useRoom(roomId: string) {
  const api = useApi()
  const tokens = useRoomTokens()
  const state = ref<RoomState>('loading')
  const room = shallowRef<RoomView>()
  const failure = ref('')
  const accessToken = computed(() => tokens.value[roomId])

  function close() {
    state.value = 'closed'
    room.value = undefined
    Reflect.deleteProperty(tokens.value, roomId)
  }

  async function load() {
    state.value = 'loading'
    try {
      room.value = await api<RoomView>(`/api/rooms/${roomId}`)
      state.value = room.value.isPrivate && !accessToken.value ? 'locked' : 'open'
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return close()
      failure.value = (error as Error).message
      state.value = 'failed'
    }
  }

  /** Confirma no servidor antes de encerrar: o relógio do navegador pode estar errado. */
  async function closeIfGone() {
    try {
      await api<RoomView>(`/api/rooms/${roomId}`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) close()
    }
  }

  async function unlock(password: string) {
    try {
      const access = await api<RoomAccess>(`/api/rooms/${roomId}/access`, {
        method: 'POST',
        body: { password }
      })
      tokens.value[roomId] = access.accessToken
      state.value = 'open'
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return close()
      throw error
    }
  }

  return { state, room, failure, accessToken, load, unlock, close, closeIfGone }
}

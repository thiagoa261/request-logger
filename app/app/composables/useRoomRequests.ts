import { io, type Socket } from 'socket.io-client'
import type { RequestSummary } from '~/types/api'

const RETRY_DELAY = 3000

interface RoomRequestsOptions {
  roomId: string
  accessToken?: string
  onClosed: () => void
  onRejected: () => void
}

export function useRoomRequests({ roomId, accessToken, onClosed, onRejected }: RoomRequestsOptions) {
  const api = useApi()
  const { apiBase } = useRuntimeConfig().public
  const requests = shallowRef<RequestSummary[]>([])
  const isLoaded = ref(false)
  const isConnected = ref(false)
  const failure = ref('')
  let socket: Socket | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let refreshRetry: ReturnType<typeof setTimeout> | undefined

  async function refresh() {
    clearTimeout(refreshRetry)
    try {
      const list = await api<RequestSummary[]>(`/api/rooms/${roomId}/requests`, { accessToken })
      // A listagem é a verdade; só o que chegou depois dela vem do estado atual.
      const newest = list[0]?.id ?? 0
      requests.value = mergeRequests(list, requests.value.filter(({ id }) => id > newest))
      failure.value = ''
      isLoaded.value = true
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return onClosed()
      failure.value = (error as Error).message
      clearTimeout(refreshRetry)
      if (socket?.connected) refreshRetry = setTimeout(refresh, RETRY_DELAY)
    }
  }

  onMounted(() => {
    socket = io(apiBase || window.location.origin, {
      path: '/api/socket.io',
      auth: { roomId, accessToken }
    })
    socket.on('connect', () => {
      isConnected.value = true
      refresh()
    })
    socket.on('disconnect', () => {
      isConnected.value = false
    })
    socket.on('connect_error', () => {
      isConnected.value = false
      if (!isLoaded.value) failure.value = 'Não foi possível conectar à sala. Tentando de novo.'
      // Recusa do servidor: o cliente não tenta sozinho outra vez.
      if (!socket?.active) {
        onRejected()
        retry = setTimeout(() => socket?.connect(), RETRY_DELAY)
      }
    })
    socket.on('request:captured', (summary: RequestSummary) => {
      requests.value = mergeRequests(requests.value, [summary])
    })
    socket.on('room:closed', onClosed)
  })

  onBeforeUnmount(() => {
    clearTimeout(retry)
    clearTimeout(refreshRetry)
    socket?.disconnect()
  })

  return { requests, isLoaded, isConnected, failure, refresh }
}

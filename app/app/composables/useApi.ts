import { FetchError } from 'ofetch'
import type { Envelope, ErrorData } from '~/types/api'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details: string[] = []
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: Record<string, unknown>
  accessToken?: string | null
}

const authorization = (accessToken?: string | null) =>
  accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined

function toApiError(error: unknown): ApiError {
  if (error instanceof FetchError && error.status) {
    const envelope = error.data as Partial<Envelope<ErrorData>> | undefined
    return new ApiError(
      error.status,
      envelope?.message ?? 'A API respondeu com um erro inesperado.',
      envelope?.data?.errors?.map(({ message }) => message)
    )
  }
  return new ApiError(0, 'Não foi possível falar com a API. Verifique se ela está no ar.')
}

export function useApi() {
  const { apiBase } = useRuntimeConfig().public

  return async <T>(
    path: string,
    { method = 'GET', body, accessToken }: ApiOptions = {}
  ): Promise<T> => {
    try {
      const { data } = await $fetch<Envelope<T>>(path, {
        baseURL: apiBase || undefined,
        method,
        body,
        headers: authorization(accessToken),
        retry: 0
      })
      return data
    } catch (error) {
      throw toApiError(error)
    }
  }
}

export function useApiDownload() {
  const { apiBase } = useRuntimeConfig().public

  return async (path: string, filename: string, accessToken?: string | null) => {
    try {
      const blob = await $fetch<Blob>(path, {
        baseURL: apiBase || undefined,
        headers: authorization(accessToken),
        responseType: 'blob',
        retry: 0
      })
      const url = URL.createObjectURL(blob)
      const link = Object.assign(document.createElement('a'), { href: url, download: filename })
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      throw toApiError(error)
    }
  }
}

export function useCaptureUrl() {
  const { apiBase } = useRuntimeConfig().public
  return (roomId: string) => `${apiBase || window.location.origin}/api/${roomId}`
}

/** Tokens de salas privadas, só na memória: recarregar a página pede a senha de novo. */
export const useRoomTokens = () =>
  useState<Record<string, string>>('room-tokens', () => ({}))

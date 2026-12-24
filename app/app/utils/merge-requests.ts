import type { RequestSummary } from '~/types/api'

export const MAX_REQUESTS = 500

export function mergeRequests(
  current: RequestSummary[],
  incoming: RequestSummary[]
): RequestSummary[] {
  const byId = new Map([...current, ...incoming].map(request => [request.id, request]))
  return [...byId.values()].sort((a, b) => b.id - a.id).slice(0, MAX_REQUESTS)
}

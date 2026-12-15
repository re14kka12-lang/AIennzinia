import type { Card, ListInfo } from '../types'

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return (await res.json()) as T
}

export function fetchLists(signal?: AbortSignal): Promise<ListInfo[]> {
  return getJson<ListInfo[]>('/api/lists', signal)
}

/** keyword が空なら全件、あれば絞り込んだ結果を返す */
export function fetchTasks(keyword: string, signal?: AbortSignal): Promise<Card[]> {
  const params = new URLSearchParams()
  if (keyword) params.set('keyword', keyword)
  const query = params.toString()
  return getJson<Card[]>(`/api/tasks${query ? `?${query}` : ''}`, signal)
}

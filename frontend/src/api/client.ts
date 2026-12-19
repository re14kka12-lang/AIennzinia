import type { Card, ListInfo, NewCard } from '../types'

/**
 * 書き込み(追加、更新、移動、削除)を、1 件ずつ順番に送る。
 * 続けて操作したときに、サーバーへ届く順が前後して、DB の順番が画面とずれるのを防ぐ。
 */
let writes: Promise<unknown> = Promise.resolve()
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = writes.then(task)
  writes = result.catch(() => undefined)
  return result
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return (await res.json()) as T
}

function send<T>(method: 'POST' | 'PATCH' | 'PUT', url: string, body: unknown): Promise<T> {
  return enqueue(() => request<T>(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }))
}

export function fetchLists(signal?: AbortSignal): Promise<ListInfo[]> {
  return request<ListInfo[]>('/api/lists', { signal })
}

/** keyword が空なら全件、あれば絞り込んだ結果を返す */
export function fetchTasks(keyword: string, signal?: AbortSignal): Promise<Card[]> {
  const params = new URLSearchParams()
  if (keyword) params.set('keyword', keyword)
  const query = params.toString()
  return request<Card[]>(`/api/tasks${query ? `?${query}` : ''}`, { signal })
}

export function addList(title: string): Promise<ListInfo> {
  return send<ListInfo>('POST', '/api/lists', { title })
}

export function addTask(listId: number, card: NewCard): Promise<Card> {
  return send<Card>('POST', '/api/tasks', { listId, ...card })
}

/** position は 1 始まり */
export function moveTask(id: number, listId: number, position: number): Promise<Card> {
  return send<Card>('PATCH', `/api/tasks/${id}/move`, { listId, position })
}

export function updateTask(id: number, card: NewCard): Promise<Card> {
  return send<Card>('PUT', `/api/tasks/${id}`, card)
}

export function deleteTask(id: number): Promise<void> {
  return enqueue(async () => {
    const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(`/api/tasks/${id}: HTTP ${res.status}`)
  })
}

/** ユーザー名が既に使われているとき(HTTP 409) */
export class DuplicateUsernameError extends Error {}

/** ユーザーを登録する。パスワードは保存せず、バックエンドでハッシュ化される */
export async function registerUser(username: string, password: string): Promise<{ id: number; username: string }> {
  const res = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (res.status === 409) throw new DuplicateUsernameError('そのユーザー名は使われています')
  if (!res.ok) throw new Error(`/api/users: HTTP ${res.status}`)
  return (await res.json()) as { id: number; username: string }
}

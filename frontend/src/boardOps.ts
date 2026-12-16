import type { BoardList, Card, SortMode } from './types'

export const cardDndId = (id: number) => `card-${id}`
export const listDndId = (id: number) => `list-${id}`

/** dnd の id(card-N / list-N)から数値を取り出す */
export function parseDndId(id: string | number): { kind: 'card' | 'list'; id: number } | null {
  const m = /^(card|list)-(\d+)$/.exec(String(id))
  return m ? { kind: m[1] as 'card' | 'list', id: Number(m[2]) } : null
}

export function findCard(lists: BoardList[], cardId: number) {
  for (const list of lists) {
    const index = list.cards.findIndex((c) => c.id === cardId)
    if (index >= 0) return { listId: list.id, index, card: list.cards[index] }
  }
  return null
}

/** カードを toListId の index(0 始まり)へ移した新しいボードを返す */
export function moveCardLocal(lists: BoardList[], cardId: number, toListId: number, index: number): BoardList[] {
  const found = findCard(lists, cardId)
  if (!found) return lists
  const without = lists.map((l) => ({ ...l, cards: l.cards.filter((c) => c.id !== cardId) }))
  return without.map((l) => {
    if (l.id !== toListId) return l
    const cards = [...l.cards]
    cards.splice(Math.max(0, Math.min(index, cards.length)), 0, { ...found.card, listId: toListId })
    return { ...l, cards }
  })
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const

/**
 * カードを、mode の並びにした新しい配列を返す。
 * 期限は近い順、優先度は高い順。未設定は最後。同じ値のときは、元の順番を保つ。
 */
export function sortCards(cards: Card[], mode: SortMode): Card[] {
  if (mode === 'manual') return cards
  const key = (c: Card) => (mode === 'due' ? c.dueDate : c.priority === null ? null : PRIORITY_RANK[c.priority])
  return [...cards].sort((a, b) => {
    const ka = key(a)
    const kb = key(b)
    if (ka === kb) return 0
    if (ka === null) return 1
    if (kb === null) return -1
    return ka < kb ? -1 : 1
  })
}

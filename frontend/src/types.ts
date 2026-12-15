export type Priority = 'high' | 'medium' | 'low'

/** GET /api/tasks の1件(仮定。実 API に合わせてここを直す) */
export interface Card {
  id: number
  listId: number
  text: string
  position: number
  priority: Priority | null
  dueDate: string | null // YYYY-MM-DD
}

/** GET /api/lists の1件(仮定) */
export interface ListInfo {
  id: number
  title: string
  position: number
}

export interface BoardList extends ListInfo {
  cards: Card[]
}

/** カード追加時の入力(優先度と期限は任意) */
export interface NewCard {
  text: string
  priority: Priority | null
  dueDate: string | null
}

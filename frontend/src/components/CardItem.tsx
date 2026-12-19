import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'
import type { Card, Priority } from '../types'

const PRIORITY: Record<Priority, { label: string; band: string; text: string }> = {
  high: { label: '高', band: 'bg-red-500', text: 'text-red-600 border-red-500' },
  medium: { label: '中', band: 'bg-orange-500', text: 'text-orange-600 border-orange-500' },
  low: { label: '低', band: 'bg-green-600', text: 'text-green-700 border-green-600' },
}

/** カードの変更内容。指定しなかった項目は、今のまま */
export type CardPatch = Partial<Pick<Card, 'text' | 'priority' | 'dueDate'>>

interface Props {
  card: Card
  /** 渡すと、カード上で編集、優先度と期限の変更、削除ができる。渡さないと表示だけ(ドラッグ中の見た目用) */
  onUpdate?: (card: Card, patch: CardPatch) => void
  onDelete?: (card: Card) => void
  /** 編集中は、ドラッグできないようにするため、親に知らせる */
  onEditingChange?: (editing: boolean) => void
}

// ボタンや入力欄の操作が、ドラッグの開始と見なされないようにする
const stop = (e: SyntheticEvent) => e.stopPropagation()

export default function CardItem({ card, onUpdate, onDelete, onEditingChange }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const cancelled = useRef(false)
  const active = useRef(false) // 確定と blur が重なっても、1 回だけ処理する
  const p = card.priority ? PRIORITY[card.priority] : null

  // 編集を始めたら、入力欄にフォーカスを移す(利用者が編集を始めた操作の直後だけで、画面を開いたときではない)
  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  function startEdit() {
    cancelled.current = false
    active.current = true
    setDraft(card.text)
    setEditing(true)
    onEditingChange?.(true)
  }

  function finishEdit(save: boolean) {
    if (!active.current) return
    active.current = false
    setEditing(false)
    onEditingChange?.(false)
    const text = draft.trim()
    // 空文字には変更できない。変えていなければ保存しない
    if (save && text && text !== card.text) onUpdate?.(card, { text })
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation()
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      finishEdit(true)
    } else if (e.key === 'Escape') {
      cancelled.current = true
      finishEdit(false)
    }
  }

  return (
    <div className="relative overflow-hidden rounded bg-white py-2 pr-2 pl-3 shadow-sm">
      {p && <span className={`absolute inset-y-0 left-0 w-1.5 ${p.band}`} aria-hidden />}
      <div className="flex items-start gap-1">
        {editing ? (
          <input
            ref={inputRef}
            value={draft}
            maxLength={500}
            aria-label="カードのテキスト"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => finishEdit(!cancelled.current)}
            className="min-w-0 flex-1 rounded border-2 border-sky-500 px-1 text-sm outline-none"
          />
        ) : (
          // ダブルクリックでの編集は、仕様(F-08)。キーボードでは、隣の「編集」ボタンから同じ編集ができる
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <p
            className="min-w-0 flex-1 break-words text-sm"
            onDoubleClick={onUpdate ? startEdit : undefined}
          >
            {card.text}
          </p>
        )}
        {onUpdate && onDelete && !editing && (
          <>
            <button
              type="button"
              aria-label="編集"
              onClick={startEdit}
              onPointerDown={stop}
              onKeyDown={stop}
              className="px-1 text-slate-400 hover:text-sky-600"
            >
              ✎
            </button>
            <button
              type="button"
              aria-label="削除"
              onClick={() => onDelete(card)}
              onPointerDown={stop}
              onKeyDown={stop}
              className="px-1 text-slate-400 hover:text-red-600"
            >
              ×
            </button>
          </>
        )}
      </div>
      {onUpdate ? (
        <div className="mt-1 flex gap-1 text-xs">
          {/* 選択欄と日付欄の操作が、ドラッグの開始と見なされないようにする */}
          <select
            onPointerDown={stop}
            onKeyDown={stop}
            value={card.priority ?? ''}
            aria-label="優先度"
            title="優先度"
            onChange={(e) => onUpdate(card, { priority: (e.target.value || null) as Priority | null })}
            className={`rounded border bg-white px-1 py-0.5 ${p ? p.text : 'border-slate-300 text-slate-400'}`}
          >
            <option value="">優先度なし</option>
            <option value="high">優先度:高</option>
            <option value="medium">優先度:中</option>
            <option value="low">優先度:低</option>
          </select>
          <input
            type="date"
            onPointerDown={stop}
            onKeyDown={stop}
            value={card.dueDate ?? ''}
            aria-label="期限"
            title="期限"
            onChange={(e) => onUpdate(card, { dueDate: e.target.value || null })}
            className={`rounded border border-slate-300 bg-white px-1 py-0.5 ${card.dueDate ? '' : 'text-slate-400'}`}
          />
        </div>
      ) : (
        (p || card.dueDate) && (
          <div className="mt-1 flex gap-2 text-xs">
            {p && <span className={`rounded border px-1.5 ${p.text}`}>優先度:{p.label}</span>}
            {card.dueDate && <span className="text-slate-500">期限 {card.dueDate.replaceAll('-', '/')}</span>}
          </div>
        )
      )}
    </div>
  )
}

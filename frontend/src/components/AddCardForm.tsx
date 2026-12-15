import { useState, type SyntheticEvent } from 'react'
import type { NewCard, Priority } from '../types'

export default function AddCardForm({ onAdd }: { onAdd: (card: NewCard) => Promise<boolean> }) {
  const [text, setText] = useState('')
  const [priority, setPriority] = useState<Priority | ''>('')
  const [dueDate, setDueDate] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: SyntheticEvent) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || busy) return
    setBusy(true)
    const ok = await onAdd({ text: trimmed, priority: priority || null, dueDate: dueDate || null })
    setBusy(false)
    if (ok) {
      setText('')
      setPriority('')
      setDueDate('')
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-1">
      <div className="flex gap-1">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="カードを追加"
          aria-label="カードを追加"
          maxLength={500}
          className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
        />
        <button
          type="submit"
          disabled={!text.trim() || busy}
          className="rounded bg-sky-600 px-3 py-1 text-sm text-white hover:bg-sky-700 disabled:opacity-50"
        >
          追加
        </button>
      </div>
      <div className="flex gap-1 text-xs">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority | '')}
          aria-label="優先度"
          className="rounded border border-slate-300 bg-white px-1 py-0.5"
        >
          <option value="">優先度なし</option>
          <option value="high">優先度:高</option>
          <option value="medium">優先度:中</option>
          <option value="low">優先度:低</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-label="期限"
          className="rounded border border-slate-300 bg-white px-1 py-0.5"
        />
      </div>
    </form>
  )
}

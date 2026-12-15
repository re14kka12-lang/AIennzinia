import { useState, type SyntheticEvent } from 'react'

export default function AddListForm({ onAdd }: { onAdd: (title: string) => Promise<boolean> }) {
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: SyntheticEvent) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || busy) return
    setBusy(true)
    const ok = await onAdd(trimmed)
    setBusy(false)
    if (ok) setTitle('')
  }

  return (
    <form onSubmit={submit} className="flex w-70 shrink-0 gap-1 self-start rounded-lg bg-white/30 p-2">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="リストを追加"
        aria-label="リストを追加"
        maxLength={100}
        className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
      />
      <button
        type="submit"
        disabled={!title.trim() || busy}
        className="rounded bg-sky-600 px-3 py-1 text-sm text-white hover:bg-sky-700 disabled:opacity-50"
      >
        追加
      </button>
    </form>
  )
}

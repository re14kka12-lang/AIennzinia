import type { Card, Priority } from '../types'

const PRIORITY: Record<Priority, { label: string; band: string; text: string }> = {
  high: { label: '高', band: 'bg-red-500', text: 'text-red-600 border-red-500' },
  medium: { label: '中', band: 'bg-orange-500', text: 'text-orange-600 border-orange-500' },
  low: { label: '低', band: 'bg-green-600', text: 'text-green-700 border-green-600' },
}

export default function CardItem({ card }: { card: Card }) {
  const p = card.priority ? PRIORITY[card.priority] : null
  return (
    <li className="relative overflow-hidden rounded bg-white py-2 pr-2 pl-3 shadow-sm">
      {p && <span className={`absolute inset-y-0 left-0 w-1.5 ${p.band}`} aria-hidden />}
      <p className="break-words text-sm">{card.text}</p>
      {(p || card.dueDate) && (
        <div className="mt-1 flex gap-2 text-xs">
          {p && (
            <span className={`rounded border px-1.5 ${p.text}`}>優先度:{p.label}</span>
          )}
          {card.dueDate && (
            <span className="text-slate-500">期限 {card.dueDate.replaceAll('-', '/')}</span>
          )}
        </div>
      )}
    </li>
  )
}

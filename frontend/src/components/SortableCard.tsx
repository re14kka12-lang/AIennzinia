import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState, type KeyboardEventHandler, type PointerEventHandler } from 'react'
import { cardDndId } from '../boardOps'
import type { Card } from '../types'
import CardItem, { type CardPatch } from './CardItem'

interface Props {
  card: Card
  draggable: boolean
  onUpdate: (card: Card, patch: CardPatch) => void
  onDelete: (card: Card) => void
}

export default function SortableCard({ card, draggable, onUpdate, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const canDrag = draggable && !editing // 編集中はドラッグできない
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: cardDndId(card.id),
    disabled: !canDrag,
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-stretch ${canDrag ? 'cursor-grab' : ''} ${isDragging ? 'opacity-40' : ''}`}
      // マウスは、カードのどこを押してもドラッグできる
      onPointerDown={listeners?.onPointerDown as PointerEventHandler | undefined}
    >
      {/* キーボードでは、このつまみにフォーカスして Space で持ち上げ、矢印キーで動かす */}
      <button
        type="button"
        ref={setActivatorNodeRef}
        disabled={!canDrag}
        aria-label="カードを移動"
        title="カードを移動"
        {...attributes}
        onKeyDown={listeners?.onKeyDown as KeyboardEventHandler | undefined}
        className="self-stretch rounded px-0.5 text-xs text-white/70 hover:text-white disabled:opacity-30"
      >
        ⠿
      </button>
      <div className="min-w-0 flex-1">
        <CardItem card={card} onUpdate={onUpdate} onDelete={onDelete} onEditingChange={setEditing} />
      </div>
    </li>
  )
}

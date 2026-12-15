import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cardDndId(card.id),
    disabled: !canDrag,
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${canDrag ? 'cursor-grab' : ''} ${isDragging ? 'opacity-40' : ''}`}
      {...attributes}
      {...listeners}
    >
      <CardItem card={card} onUpdate={onUpdate} onDelete={onDelete} onEditingChange={setEditing} />
    </li>
  )
}

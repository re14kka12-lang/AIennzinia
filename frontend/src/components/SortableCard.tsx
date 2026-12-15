import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cardDndId } from '../boardOps'
import type { Card } from '../types'
import CardItem from './CardItem'

export default function SortableCard({ card, draggable }: { card: Card; draggable: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cardDndId(card.id),
    disabled: !draggable,
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${draggable ? 'cursor-grab' : ''} ${isDragging ? 'opacity-40' : ''}`}
      {...attributes}
      {...listeners}
    >
      <CardItem card={card} />
    </li>
  )
}

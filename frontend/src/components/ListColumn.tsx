import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { cardDndId, listDndId } from '../boardOps'
import type { BoardList, Card, NewCard } from '../types'
import type { CardPatch } from './CardItem'
import AddCardForm from './AddCardForm'
import SortableCard from './SortableCard'

interface Props {
  list: BoardList
  editable: boolean
  onAddCard: (listId: number, card: NewCard) => Promise<boolean>
  onUpdateCard: (card: Card, patch: CardPatch) => void
  onDeleteCard: (card: Card) => void
}

export default function ListColumn({ list, editable, onAddCard, onUpdateCard, onDeleteCard }: Props) {
  // カードのないリストにも、ドロップできるようにする
  const { setNodeRef, isOver } = useDroppable({ id: listDndId(list.id), disabled: !editable })
  return (
    <section
      ref={setNodeRef}
      className={`w-70 shrink-0 self-start rounded-lg p-2 ${isOver ? 'bg-slate-300' : 'bg-slate-200'}`}
    >
      <h2 className="flex items-baseline justify-between px-1 pb-2 font-semibold">
        <span>{list.title}</span>
        <span className="text-xs font-normal text-slate-500">{list.cards.length}</span>
      </h2>
      <SortableContext items={list.cards.map((c) => cardDndId(c.id))} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-2 flex-col gap-2">
          {list.cards.map((card) => (
            <SortableCard
              key={card.id}
              card={card}
              draggable={editable}
              onUpdate={onUpdateCard}
              onDelete={onDeleteCard}
            />
          ))}
        </ul>
      </SortableContext>
      {editable && <AddCardForm onAdd={(card) => onAddCard(list.id, card)} />}
    </section>
  )
}

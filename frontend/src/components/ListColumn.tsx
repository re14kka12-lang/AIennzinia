import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { cardDndId, listDndId } from '../boardOps'
import type { BoardList, Card, NewCard, SortMode } from '../types'
import type { CardPatch } from './CardItem'
import AddCardForm from './AddCardForm'
import SortableCard from './SortableCard'

interface Props {
  /** 表示する並びにしたリスト */
  list: BoardList
  editable: boolean
  sortMode: SortMode
  onSortChange: (mode: SortMode) => void
  onAddCard: (listId: number, card: NewCard) => Promise<boolean>
  onUpdateCard: (card: Card, patch: CardPatch) => void
  onDeleteCard: (card: Card) => void
}

export default function ListColumn({ list, editable, sortMode, onSortChange, onAddCard, onUpdateCard, onDeleteCard }: Props) {
  // カードのないリストにも、ドロップできるようにする
  const { setNodeRef, isOver } = useDroppable({ id: listDndId(list.id), disabled: !editable })
  return (
    <section
      ref={setNodeRef}
      className={`w-70 shrink-0 self-start rounded-lg p-2 ${isOver ? 'bg-slate-300' : 'bg-slate-200'}`}
    >
      <div className="flex items-center gap-2 px-1 pb-2">
        <h2 className="min-w-0 flex-1 truncate font-semibold">{list.title}</h2>
        <label className="sr-only" htmlFor={`sort-${list.id}`}>
          {list.title}の並び
        </label>
        <select
          id={`sort-${list.id}`}
          value={sortMode}
          onChange={(e) => onSortChange(e.target.value as SortMode)}
          className="rounded bg-white px-1 py-0.5 text-xs text-slate-600"
        >
          <option value="manual">手動順</option>
          <option value="due">期限順</option>
          <option value="priority">優先度順</option>
        </select>
        <span className="text-xs text-slate-500">{list.cards.length}</span>
      </div>
      <SortableContext id={listDndId(list.id)} items={list.cards.map((c) => cardDndId(c.id))} strategy={verticalListSortingStrategy}>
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

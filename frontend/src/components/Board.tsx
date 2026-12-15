import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useRef, useState } from 'react'
import { findCard, moveCardLocal, parseDndId } from '../boardOps'
import type { BoardList, Card, NewCard } from '../types'
import AddListForm from './AddListForm'
import CardItem, { type CardPatch } from './CardItem'
import ListColumn from './ListColumn'

interface Props {
  lists: BoardList[]
  /** false のとき(検索で絞り込み中など)は、追加と移動をできなくする */
  editable: boolean
  onAddList: (title: string) => Promise<boolean>
  onAddCard: (listId: number, card: NewCard) => Promise<boolean>
  onUpdateCard: (card: Card, patch: CardPatch) => void
  onDeleteCard: (card: Card) => void
  /** 画面上のボードを書き換える(ドラッグ中の見た目) */
  onChange: (change: (lists: BoardList[]) => BoardList[]) => void
  /** ドロップが確定した。position は 1 始まり */
  onMove: (cardId: number, listId: number, position: number) => void
}

export default function Board({ lists, editable, onAddList, onAddCard, onUpdateCard, onDeleteCard, onChange, onMove }: Props) {
  const [active, setActive] = useState<Card | null>(null)
  const start = useRef<{ listId: number; index: number } | null>(null)

  const sensors = useSensors(
    // 少し動かしてからドラッグにする(クリックやフォーム操作を邪魔しない)
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function onDragStart(e: DragStartEvent) {
    const id = parseDndId(e.active.id)
    const found = id && findCard(lists, id.id)
    if (!found) return
    start.current = { listId: found.listId, index: found.index }
    setActive(found.card)
  }

  /** ドラッグ中に別のリストへ入ったら、そのリストにカードを移して見せる */
  function onDragOver(e: DragOverEvent) {
    const a = parseDndId(e.active.id)
    const o = e.over && parseDndId(e.over.id)
    if (!a || !o) return
    const from = findCard(lists, a.id)
    if (!from) return
    if (o.kind === 'list') {
      if (from.listId === o.id) return
      const target = lists.find((l) => l.id === o.id)
      onChange((ls) => moveCardLocal(ls, a.id, o.id, target ? target.cards.length : 0))
    } else {
      const over = findCard(lists, o.id)
      if (!over || over.listId === from.listId) return
      onChange((ls) => moveCardLocal(ls, a.id, over.listId, over.index))
    }
  }

  function onDragEnd(e: DragEndEvent) {
    const a = parseDndId(e.active.id)
    const o = e.over && parseDndId(e.over.id)
    const from = start.current
    start.current = null
    setActive(null)
    if (!a || !from) return
    let now = findCard(lists, a.id)
    if (!now) return
    // 同じリスト内の並び替え
    if (o?.kind === 'card' && o.id !== a.id) {
      const over = findCard(lists, o.id)
      if (over && over.listId === now.listId && over.index !== now.index) {
        onChange((ls) => moveCardLocal(ls, a.id, over.listId, over.index))
        now = { ...now, index: over.index }
      }
    }
    if (now.listId === from.listId && now.index === from.index) return
    onMove(a.id, now.listId, now.index + 1)
  }

  function onDragCancel() {
    // 元の位置に戻す
    const from = start.current
    start.current = null
    setActive(null)
    if (from && active) onChange((ls) => moveCardLocal(ls, active.id, from.listId, from.index))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex gap-3 overflow-x-auto px-6 pb-6">
        {lists.map((list) => (
          <ListColumn
            key={list.id}
            list={list}
            editable={editable}
            onAddCard={onAddCard}
            onUpdateCard={onUpdateCard}
            onDeleteCard={onDeleteCard}
          />
        ))}
        {editable && <AddListForm onAdd={onAddList} />}
      </div>
      <DragOverlay>{active ? <CardItem card={active} /> : null}</DragOverlay>
    </DndContext>
  )
}

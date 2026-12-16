import { useState } from 'react'
import { addList, addTask, deleteTask, moveTask, updateTask } from './api/client'
import Board from './components/Board'
import ErrorBanner from './components/ErrorBanner'
import Header from './components/Header'
import RegisterForm from './components/RegisterForm'
import { useBoard } from './hooks/useBoard'
import { useSortModes } from './hooks/useSortModes'
import type { CardPatch } from './components/CardItem'
import type { Card, NewCard } from './types'

const LOAD_ERROR = 'データを読み込めませんでした。サーバーが起動しているか確認してください'
const SAVE_ERROR = '保存できませんでした。サーバーが起動しているか確認してください'

export default function App() {
  const [keyword, setKeyword] = useState('')
  const { lists, loading, error, reload, update } = useBoard(keyword)
  const { modeOf, setMode } = useSortModes()
  const [saveError, setSaveError] = useState(false)
  const [registering, setRegistering] = useState(false)

  // 絞り込み中は一部のカードしか見えず、順番がずれるため、追加と移動はできない
  const editable = keyword === '' && !error
  const noMatch = keyword !== '' && !loading && !error && lists.every((l) => l.cards.length === 0)

  /** 保存に失敗したら、エラーを出して、DB の内容に合わせて読み直す */
  function failed() {
    setSaveError(true)
    reload()
  }

  async function onAddList(title: string) {
    try {
      const created = await addList(title)
      update((ls) => [...ls, { ...created, cards: [] }])
      return true
    } catch {
      failed()
      return false
    }
  }

  async function onAddCard(listId: number, card: NewCard) {
    try {
      const created = await addTask(listId, card)
      update((ls) => ls.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, created] } : l)))
      return true
    } catch {
      failed()
      return false
    }
  }

  function onMove(cardId: number, listId: number, position: number) {
    moveTask(cardId, listId, position).catch(failed)
  }

  /**
   * 期限順・優先度順のリスト内で並び替えた。表示中の順番を、そのリストの手動順にして保存する。
   * 保存は、保存済みの順番と違う位置から後ろのカードを、順に移動して行う。
   */
  function onReorder(listId: number, ids: number[]) {
    const list = lists.find((l) => l.id === listId)
    if (!list) return
    const before = list.cards.map((c) => c.id)
    setMode(listId, 'manual')
    update((ls) =>
      ls.map((l) => {
        if (l.id !== listId) return l
        const byId = new Map(l.cards.map((c) => [c.id, c]))
        return { ...l, cards: ids.flatMap((id) => byId.get(id) ?? []) }
      }),
    )
    const first = ids.findIndex((id, i) => id !== before[i])
    if (first < 0) return
    void (async () => {
      for (let i = first; i < ids.length; i++) await moveTask(ids[i], listId, i + 1)
    })().catch(failed)
  }

  /** 画面にすぐ反映して、保存する(優先度と期限は、変更するとすぐ保存される) */
  function onUpdateCard(card: Card, patch: CardPatch) {
    const next = { ...card, ...patch }
    update((ls) => ls.map((l) => ({ ...l, cards: l.cards.map((c) => (c.id === card.id ? next : c)) })))
    updateTask(card.id, { text: next.text, priority: next.priority, dueDate: next.dueDate }).catch(failed)
  }

  function onDeleteCard(card: Card) {
    update((ls) => ls.map((l) => ({ ...l, cards: l.cards.filter((c) => c.id !== card.id) })))
    deleteTask(card.id).catch(failed)
  }

  const message = error ? LOAD_ERROR : saveError ? SAVE_ERROR : null

  return (
    <>
      <Header onSearch={setKeyword} onRegister={() => setRegistering(true)} />
      {registering && <RegisterForm onClose={() => setRegistering(false)} />}
      {message && (
        <ErrorBanner
          message={message}
          onClose={() => {
            setSaveError(false)
            if (error) reload()
          }}
        />
      )}
      {loading && lists.length === 0 && <p className="px-6 text-white">読み込み中…</p>}
      {noMatch && <p className="px-6 pb-3 text-white">該当するカードがありません</p>}
      {keyword !== '' && <p className="px-6 pb-3 text-sm text-white/80">絞り込み中は、追加と移動はできません</p>}
      <Board
        lists={lists}
        editable={editable}
        onAddList={onAddList}
        onAddCard={onAddCard}
        onUpdateCard={onUpdateCard}
        onDeleteCard={onDeleteCard}
        onChange={update}
        onMove={onMove}
        modeOf={modeOf}
        onSortChange={setMode}
        onReorder={onReorder}
      />
    </>
  )
}

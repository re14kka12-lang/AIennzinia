import { useState } from 'react'
import { addList, addTask, moveTask } from './api/client'
import Board from './components/Board'
import ErrorBanner from './components/ErrorBanner'
import Header from './components/Header'
import { useBoard } from './hooks/useBoard'
import type { NewCard } from './types'

const LOAD_ERROR = 'データを読み込めませんでした。サーバーが起動しているか確認してください'
const SAVE_ERROR = '保存できませんでした。サーバーが起動しているか確認してください'

export default function App() {
  const [keyword, setKeyword] = useState('')
  const { lists, loading, error, reload, update } = useBoard(keyword)
  const [saveError, setSaveError] = useState(false)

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

  const message = error ? LOAD_ERROR : saveError ? SAVE_ERROR : null

  return (
    <>
      <Header onSearch={setKeyword} />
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
        onChange={update}
        onMove={onMove}
      />
    </>
  )
}

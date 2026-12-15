import { useState } from 'react'
import Board from './components/Board'
import ErrorBanner from './components/ErrorBanner'
import Header from './components/Header'
import { useBoard } from './hooks/useBoard'

const LOAD_ERROR = 'データを読み込めませんでした。サーバーが起動しているか確認してください'

export default function App() {
  const [keyword, setKeyword] = useState('')
  const { lists, loading, error, reload } = useBoard(keyword)

  const noMatch = keyword !== '' && !loading && !error && lists.every((l) => l.cards.length === 0)

  return (
    <>
      <Header onSearch={setKeyword} />
      {error && (
        <ErrorBanner
          message={LOAD_ERROR}
          onClose={reload}
        />
      )}
      {loading && lists.length === 0 && <p className="px-6 text-white">読み込み中…</p>}
      {noMatch && <p className="px-6 pb-3 text-white">該当するカードがありません</p>}
      <Board lists={lists} />
    </>
  )
}

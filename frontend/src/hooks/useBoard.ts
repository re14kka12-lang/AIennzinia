import { useEffect, useState } from 'react'
import { fetchLists, fetchTasks } from '../api/client'
import type { BoardList } from '../types'

interface Result {
  requestKey: string
  lists: BoardList[]
  error: boolean
}

/** keyword に一致するカードを、リスト構成を保ったまま返す */
export function useBoard(keyword: string) {
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [lastLists, setLastLists] = useState<BoardList[]>([])
  const requestKey = `${reloadCount}:${keyword}`

  useEffect(() => {
    // 古い応答が新しい応答を上書きしないよう、前のリクエストは中断する
    const controller = new AbortController()
    Promise.all([fetchLists(controller.signal), fetchTasks(keyword, controller.signal)])
      .then(([lists, cards]) => {
        const board = [...lists]
          .sort((a, b) => a.position - b.position)
          .map((list) => ({
            ...list,
            cards: cards.filter((c) => c.listId === list.id).sort((a, b) => a.position - b.position),
          }))
        setResult({ requestKey, lists: board, error: false })
        setLastLists(board)
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setResult({ requestKey, lists: [], error: true })
      })
    return () => controller.abort()
  }, [keyword, requestKey])

  const loading = result?.requestKey !== requestKey
  const error = !loading && result.error
  // 読み込み中は直前のボードを表示したままにして、ちらつきを防ぐ
  const lists = !loading && !result.error ? result.lists : lastLists

  /** 画面上のボードを(サーバーの応答を待たずに)書き換える */
  function update(change: (lists: BoardList[]) => BoardList[]) {
    setResult((r) => (r && !r.error ? { ...r, lists: change(r.lists) } : r))
    setLastLists(change)
  }

  return { lists, loading, error, reload: () => setReloadCount((n) => n + 1), update }
}

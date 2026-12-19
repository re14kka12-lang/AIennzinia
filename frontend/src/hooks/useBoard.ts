import { useEffect, useState } from 'react'
import { fetchLists, fetchTasks } from '../api/client'
import type { BoardList } from '../types'

const requestKey = (reloadCount: number, keyword: string) => `${reloadCount}:${keyword}`

/** keyword に一致するカードを、リスト構成を保ったまま返す */
export function useBoard(keyword: string) {
  // 読み込み中と失敗のときも、直前のボードを持ち続ける(ちらつきを防ぐ)
  const [lists, setLists] = useState<BoardList[]>([])
  const [reloadCount, setReloadCount] = useState(0)
  // 最後に応答があった依頼(keyword と読み直しの回数)と、その結果。今の依頼と違えば、読み込み中
  const [done, setDone] = useState<{ key: string; error: boolean } | null>(null)
  const key = requestKey(reloadCount, keyword)

  useEffect(() => {
    // 古い応答が新しい応答を上書きしないよう、前のリクエストは中断する
    const controller = new AbortController()
    const requested = requestKey(reloadCount, keyword)
    Promise.all([fetchLists(controller.signal), fetchTasks(keyword, controller.signal)])
      .then(([listInfos, cards]) => {
        setLists(
          [...listInfos]
            .sort((a, b) => a.position - b.position)
            .map((list) => ({
              ...list,
              cards: cards.filter((c) => c.listId === list.id).sort((a, b) => a.position - b.position),
            })),
        )
        setDone({ key: requested, error: false })
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setDone({ key: requested, error: true })
      })
    return () => controller.abort()
  }, [keyword, reloadCount])

  return {
    lists,
    loading: done?.key !== key,
    error: done?.key === key && done.error,
    reload: () => setReloadCount((n) => n + 1),
    /** 画面上のボードを(サーバーの応答を待たずに)書き換える */
    update: (change: (lists: BoardList[]) => BoardList[]) => setLists(change),
  }
}

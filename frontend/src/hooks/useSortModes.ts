import { useEffect, useState } from 'react'
import type { SortMode } from '../types'

const STORAGE_KEY = 'sortModes'
const MODES: SortMode[] = ['manual', 'due', 'priority']

function load(): Record<number, SortMode> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (typeof raw !== 'object' || raw === null) return {}
    const result: Record<number, SortMode> = {}
    for (const [id, mode] of Object.entries(raw)) {
      if (MODES.includes(mode as SortMode)) result[Number(id)] = mode as SortMode
    }
    return result
  } catch {
    return {}
  }
}

/** リストごとの並び(手動順・期限順・優先度順)。ブラウザに保存して、再読み込み後も残す */
export function useSortModes() {
  const [modes, setModes] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(modes))
    } catch {
      // 保存できなくても、並びの切り替えは使える
    }
  }, [modes])

  return {
    modeOf: (listId: number): SortMode => modes[listId] ?? 'manual',
    setMode: (listId: number, mode: SortMode) => setModes((m) => ({ ...m, [listId]: mode })),
  }
}

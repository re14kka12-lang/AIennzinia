import { useEffect, useState } from 'react'

interface Props {
  onSearch: (keyword: string) => void
  onRegister: () => void
}

export default function Header({ onSearch, onRegister }: Props) {
  const [input, setInput] = useState('')

  // 入力が止まってから 300ms 後に検索する
  useEffect(() => {
    const timer = setTimeout(() => onSearch(input.trim()), 300)
    return () => clearTimeout(timer)
  }, [input, onSearch])

  return (
    <header className="flex items-center justify-between gap-4 px-6 py-4">
      <h1 className="text-xl font-bold text-white">シンプルタスクボード</h1>
      <div className="flex items-center gap-2">
        <label htmlFor="search" className="sr-only">
          カードを検索
        </label>
        <input
          id="search"
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="カードを検索"
          className="w-64 rounded bg-white/90 px-3 py-1.5 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-sky-300"
        />
        {input && (
          <button
            type="button"
            onClick={() => setInput('')}
            className="rounded bg-white/25 px-3 py-1.5 text-sm text-white hover:bg-white/40"
          >
            クリア
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onRegister}
        title="ユーザーを登録する"
        className="rounded bg-white/25 px-3 py-1.5 text-sm text-white hover:bg-white/40"
      >
        ユーザー登録
      </button>
    </header>
  )
}

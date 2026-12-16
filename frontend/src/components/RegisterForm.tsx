import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { DuplicateUsernameError, registerUser } from '../api/client'

const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,30}$/

/** 入力の問題を日本語で返す。問題がなければ null */
function validate(username: string, password: string, confirm: string): string | null {
  if (!USERNAME_PATTERN.test(username)) return 'ユーザー名は、半角の英数字、_、- を使って 3〜30 文字で入力してください'
  if (password.length < 8 || password.length > 72 || !/^[\x20-\x7e]+$/.test(password))
    return 'パスワードは、半角の英数字と記号で 8〜72 文字で入力してください'
  if (password !== confirm) return '確認用のパスワードが一致しません'
  return null
}

export default function RegisterForm({ onClose }: { onClose: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const firstInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    firstInput.current?.focus()
  }, [])

  // Esc で閉じる
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function submit(e: SyntheticEvent) {
    e.preventDefault()
    if (busy) return
    const name = username.trim()
    const problem = validate(name, password, confirm)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await registerUser(name, password)
      setDone(`${name} を登録しました`)
      setUsername('')
      setPassword('')
      setConfirm('')
    } catch (err) {
      setError(
        err instanceof DuplicateUsernameError
          ? err.message
          : '登録できませんでした。サーバーが起動しているか確認してください',
      )
    } finally {
      setBusy(false)
    }
  }

  const inputClass = 'w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-title"
        className="w-96 max-w-[90vw] space-y-3 rounded-lg bg-white p-5 shadow-xl"
      >
        <h2 id="register-title" className="text-lg font-bold text-slate-800">
          ユーザー登録
        </h2>
        <label className="block text-sm text-slate-700">
          ユーザー名(半角英数字、_、-、3〜30 文字)
          <input
            ref={firstInput}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={30}
            autoComplete="username"
            className={inputClass}
          />
        </label>
        <label className="block text-sm text-slate-700">
          パスワード(8〜72 文字)
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={72}
            autoComplete="new-password"
            className={inputClass}
          />
        </label>
        <label className="block text-sm text-slate-700">
          パスワード(確認)
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            maxLength={72}
            autoComplete="new-password"
            className={inputClass}
          />
        </label>
        {error && (
          <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="rounded bg-green-100 px-3 py-2 text-sm text-green-800">
            {done}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
            閉じる
          </button>
          <button
            type="submit"
            disabled={!username.trim() || !password || !confirm || busy}
            className="rounded bg-sky-600 px-3 py-1.5 text-sm text-white hover:bg-sky-700 disabled:opacity-50"
          >
            登録
          </button>
        </div>
      </form>
    </div>
  )
}

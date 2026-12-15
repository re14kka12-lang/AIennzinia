export default function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      role="alert"
      className="mx-6 mb-3 flex items-center justify-between rounded bg-red-100 px-4 py-2 text-sm text-red-800"
    >
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="閉じる" className="ml-4 font-bold hover:text-red-950">
        ×
      </button>
    </div>
  )
}

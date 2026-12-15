import type { BoardList } from '../types'
import ListColumn from './ListColumn'

export default function Board({ lists }: { lists: BoardList[] }) {
  return (
    <div className="flex gap-3 overflow-x-auto px-6 pb-6">
      {lists.map((list) => (
        <ListColumn key={list.id} list={list} />
      ))}
    </div>
  )
}

import type { BoardList } from '../types'
import CardItem from './CardItem'

export default function ListColumn({ list }: { list: BoardList }) {
  return (
    <section className="w-70 shrink-0 self-start rounded-lg bg-slate-200 p-2">
      <h2 className="flex items-baseline justify-between px-1 pb-2 font-semibold">
        <span>{list.title}</span>
        <span className="text-xs font-normal text-slate-500">{list.cards.length}</span>
      </h2>
      <ul className="flex flex-col gap-2">
        {list.cards.map((card) => (
          <CardItem key={card.id} card={card} />
        ))}
      </ul>
    </section>
  )
}

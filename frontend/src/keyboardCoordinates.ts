import { KeyboardCode, type KeyboardCoordinateGetter } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { parseDndId } from './boardOps'

/**
 * キーボードでカードを動かすときの移動先を決める。dnd-kit の sortableKeyboardCoordinates の前に、候補を絞る。
 *
 * そのままだと、次の 2 つが起きる。
 * - カードが今いるリストの列も、候補になる。列はカードより左端が 8px(padding の分)左にあるため、
 *   ←を押しても最初は自分の列に動くだけで、隣のリストへ移るのに 2 回かかる
 * - ←→で、2 つ先のリストのカードや、カードのない小さなリストを飛び越えて、遠くのカードが最寄りになる
 *
 * そこで、候補を次のものだけにする。カードが今いるリストは、SortableContext の id(リストの dnd の id)で分かる。
 * - ↑↓: 今いるリストのカード(自分の列は除く)
 * - ←→: 隣のリストの列と、そのカード。隣のリストが空でも、列自体が候補なので移れる
 */
export const boardKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { active, droppableContainers, droppableRects } = args.context
  const ownListId = active ? droppableContainers.get(active.id)?.data.current?.sortable?.containerId : undefined
  const ownRect = ownListId === undefined ? undefined : droppableRects.get(ownListId)
  const isDirection =
    event.code === KeyboardCode.Up ||
    event.code === KeyboardCode.Down ||
    event.code === KeyboardCode.Left ||
    event.code === KeyboardCode.Right
  if (!isDirection || ownListId === undefined || !ownRect) return sortableKeyboardCoordinates(event, args)

  const enabled = droppableContainers.getEnabled()
  let target = ownRect
  if (event.code === KeyboardCode.Left || event.code === KeyboardCode.Right) {
    const toLeft = event.code === KeyboardCode.Left
    // 隣のリストの列: 進む向きにある列のうち、いちばん近いもの
    const columns = enabled
      .filter((c) => c.id !== ownListId && parseDndId(c.id)?.kind === 'list')
      .flatMap((c) => droppableRects.get(c.id) ?? [])
      .filter((r) => (toLeft ? r.left < ownRect.left : r.left > ownRect.left))
    if (columns.length === 0) return undefined
    target = columns.reduce((a, b) => (Math.abs(a.left - ownRect.left) <= Math.abs(b.left - ownRect.left) ? a : b))
  }

  const inTarget = enabled.filter((c) => {
    const rect = droppableRects.get(c.id)
    if (!rect || c.id === ownListId) return false
    return rect.left >= target.left && rect.left < target.right
  })

  // sortableKeyboardCoordinates が使うのは get と getEnabled だけ
  const narrowed = {
    get: (id: string | number) => droppableContainers.get(id),
    getEnabled: () => inTarget,
  } as typeof droppableContainers
  return sortableKeyboardCoordinates(event, { ...args, context: { ...args.context, droppableContainers: narrowed } })
}

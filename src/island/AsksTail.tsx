import type { Bot } from '../../shared/bot'
import type { Decision } from '../../shared/decisions'
import { strings } from '../../shared/strings'
import { ASK_KINDS, askTitle } from '../askLabels'
import { AskDot } from './AskCard'

interface Props {
  pending: Decision[] // at least one, oldest first
  bots: Bot[]
  onOpen: (seq: number) => void // shows that ask, the oldest, opened
}

/** After the bot on the resting island: what waits on the user, the ask itself while there is only one. */
export function AsksTail({ pending, bots, onOpen }: Props) {
  const [first] = pending
  if (!first) return null
  return (
    <button
      type="button"
      onClick={() => onOpen(first.seq)}
      className="flex h-[30px] items-center gap-2 pr-3.5 text-md whitespace-nowrap"
    >
      <span className="h-3.5 w-px bg-white/20" />
      <AskDot icon={pending.length === 1 ? ASK_KINDS[first.ask.kind].icon : 'help'} />
      <span className="max-w-[240px] truncate">
        {pending.length === 1 ? askTitle(first.ask, bots) : strings().island.asks.waiting(pending.length)}
      </span>
    </button>
  )
}

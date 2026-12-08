import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { type ReactNode, useMemo, useRef, useState } from 'react'
import type { Bot } from '../../shared/bot'
import type { Entry } from '../../shared/bridge'
import { strings } from '../../shared/strings'
import { trustOf } from '../../shared/trust'
import { BotAvatar } from '../bot/BotAvatar'
import { AskCard } from '../island/AskCard'
import { AskDialog } from '../island/AskDialog'
import type { Decisions } from '../useDecisions'
import { Icon } from '../ui/Icon'
import { POP } from '../ui/motion'
import { useLightDismiss } from '../ui/useLightDismiss'

interface Props {
  bot: Bot
  bots: Bot[] // whose duty or skills a card is about
  entries: Entry[]
  decisions: Decisions
}

/**
 * The chat's title on a phone, in place of the island: a phone has an island of its own right above it. What waits on
 * the user is a blue count beside it, which drops the island's card below it.
 */
export function PhoneTitle({ bot, bots, entries, decisions }: Props) {
  const { level } = useMemo(() => trustOf(entries), [entries])
  const ref = useRef<HTMLDivElement>(null)
  const [looking, setLooking] = useState<{ botId: string; seq: number } | null>(null)
  const { pending, shown, ignored } = decisions
  const looked = looking?.botId === bot.id ? pending.find(({ seq }) => seq === looking.seq) : undefined
  const words = strings().island.asks
  useLightDismiss(ref, shown !== undefined, () => decisions.show(null))
  const [first] = pending
  return (
    <div ref={ref} className="pointer-events-auto relative flex items-center gap-1.5">
      <span className="flex h-[30px] items-center gap-1.5 rounded-full bg-surface/90 pr-2.5 pl-1 shadow-card backdrop-blur-md">
        <BotAvatar bot={bot} size={22} />
        <b className="max-w-[150px] truncate text-md font-semibold">{bot.name}</b>
        <span className="shrink-0 rounded-sm bg-bubble px-1.5 text-xs font-semibold text-soft tabular-nums">
          Lv.{level}
        </span>
      </span>
      {first ? (
        <button
          type="button"
          aria-label={words.waiting(pending.length)}
          onClick={() => decisions.show(shown ? null : first.seq)}
          className="flex h-[30px] items-center gap-1 rounded-full bg-accent pr-3 pl-2 text-sm font-semibold text-white tabular-nums shadow-card"
        >
          <Icon name="help" size={16} />
          {pending.length}
        </button>
      ) : (
        ignored && (
          <button
            type="button"
            onClick={decisions.undoIgnore}
            className="flex h-[30px] items-center gap-1 rounded-full bg-surface/90 pr-3 pl-2 text-sm text-soft shadow-card backdrop-blur-md"
          >
            <Icon name="eyeOff" size={16} />
            {words.undo}
          </button>
        )
      )}
      <AnimatePresence>
        {shown && (
          <DroppedCard key={shown.seq}>
            <AskCard
              decision={shown}
              pending={pending}
              bots={bots}
              chatBotId={bot.id}
              onShow={decisions.show}
              onAnswer={(answer) => decisions.answer(shown.seq, answer)}
              onLook={() => {
                decisions.show(null)
                setLooking({ botId: bot.id, seq: shown.seq })
              }}
              onIgnore={() => decisions.ignore(shown.seq)}
              onUndo={ignored && decisions.undoIgnore}
            />
          </DroppedCard>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {looked && <AskDialog decision={looked} bot={bot} bots={bots} onClose={() => setLooking(null)} />}
      </AnimatePresence>
    </div>
  )
}

/** The island's card, dropped below the title while it is open. */
function DroppedCard({ children }: { children: ReactNode }) {
  return (
    <motion.div
      {...POP}
      inert={!useIsPresent()}
      className="absolute top-[38px] left-1/2 w-max -translate-x-1/2 overflow-hidden rounded-3xl bg-black text-white shadow-pop"
    >
      {children}
    </motion.div>
  )
}

import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { type Bot, PALETTE } from '../../shared/bot'
import { strings } from '../../shared/strings'
import { BotAvatar } from '../bot/BotAvatar'
import { Icon } from '../ui/Icon'
import { EASE_SHARP } from '../ui/motion'
import { useAutoDismiss } from '../ui/useAutoDismiss'
import { GUIDE_TASKS, type Guide, type GuideTask, nextTask, TASK_SECONDS, tookLabel } from './guideState'
import type { Reward } from './useGuide'

const CHEER_MS = 6000
const RING_RADIUS = 29
const RING_LENGTH = 2 * Math.PI * RING_RADIUS
const SPARK_COLORS = PALETTE.filter((color) => !['ink', 'cocoa', 'slate'].includes(color.id)).map(
  (color) => color.value,
)

interface Props {
  reward: Reward
  guide: Guide
  mainBot: Bot
  onDismiss: () => void
  onNext: (task: GuideTask) => void
  onLookAround: () => void
  onGraduate: () => void
}

/** The island turned into a card: a task of 新手指引 just done and the next one, or the whole of it done. */
export function GuideReward({ reward, guide, mainBot, onDismiss, onNext, onLookAround, onGraduate }: Props) {
  useAutoDismiss(reward.kind === 'cheer' ? reward.id : undefined, CHEER_MS, onDismiss)
  return (
    <motion.div
      role={reward.kind === 'cheer' ? 'status' : 'dialog'}
      aria-label={reward.kind === 'cheer' ? strings().guide.cheer.status(reward.count) : strings().guide.finale.status}
      initial={{ opacity: 0, scaleX: 0.7, scaleY: 0.4 }}
      animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.32, ease: EASE_SHARP }}
      className="no-drag pointer-events-auto relative flex w-[300px] origin-top flex-col items-center rounded-3xl bg-black px-5 pt-[22px] pb-4 text-center text-white shadow-pop"
    >
      {reward.kind === 'cheer' ? (
        <Cheer
          count={reward.count}
          task={reward.task}
          guide={guide}
          mainBot={mainBot}
          onLater={onDismiss}
          onNext={onNext}
        />
      ) : (
        <Finale tookMs={reward.tookMs} mainBot={mainBot} onLookAround={onLookAround} onGraduate={onGraduate} />
      )}
    </motion.div>
  )
}

interface CheerProps {
  count: number
  task: GuideTask
  guide: Guide
  mainBot: Bot
  onLater: () => void
  onNext: (task: GuideTask) => void
}

function Cheer({ count, task, guide, mainBot, onLater, onNext }: CheerProps) {
  const words = strings().guide
  const next = nextTask(guide)
  return (
    <>
      <Sparks count={16} />
      <ProgressRing count={count}>
        <Icon name="check" size={22} />
      </ProgressRing>
      <div className="mt-3 text-sm font-semibold tracking-[2px] text-white/60">{words.cheer.label}</div>
      <div className="mt-1 flex items-baseline gap-1.5 text-xl leading-[1.25] font-extrabold tabular-nums">
        {words.cheer.done}
        <span className="block h-[1.25em] overflow-hidden">
          <motion.span
            className="block"
            initial={{ y: 0 }}
            animate={{ y: '-50%' }}
            transition={{ delay: 0.75, type: 'spring', bounce: 0.4, visualDuration: 0.4 }}
          >
            <span className="block">{count - 1}</span>
            <span className="block">{count}</span>
          </motion.span>
        </span>
        <span className="text-md font-semibold text-white/40">/ {GUIDE_TASKS.length}</span>
      </div>
      <div className="mt-3 rounded-md bg-white/10 px-3 py-1.5 text-xs text-white/60">
        {words.tasks[task].win(mainBot.name)}
      </div>
      {next && (
        <p className="mt-3 text-xs text-white/60">
          {words.cheer.next(words.tasks[next].title(mainBot.name), TASK_SECONDS[next])}
        </p>
      )}
      <div className="mt-3.5 flex gap-2">
        <Pill onClick={onLater}>{words.cheer.later}</Pill>
        {next && (
          <Pill isPrimary onClick={() => onNext(next)}>
            {words.cheer.go}
          </Pill>
        )}
      </div>
    </>
  )
}

interface FinaleProps {
  tookMs: number
  mainBot: Bot
  onLookAround: () => void
  onGraduate: () => void
}

function Finale({ tookMs, mainBot, onLookAround, onGraduate }: FinaleProps) {
  const words = strings().guide
  const capped = { ...mainBot, avatar: undefined, outfit: ['gradCap' as const] }
  return (
    <>
      <Sparks count={20} />
      <ProgressRing count={GUIDE_TASKS.length} isLight>
        <motion.span
          initial={{ opacity: 0, y: -18, rotate: -18 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ delay: 0.5, type: 'spring', bounce: 0.45, visualDuration: 0.45 }}
        >
          <BotAvatar bot={capped} size={36} animated={false} />
        </motion.span>
      </ProgressRing>
      <div className="mt-3 text-sm font-semibold tracking-[2px] text-white/60">{words.cheer.label}</div>
      <div className="mt-1 text-xl leading-[1.25] font-extrabold">{words.finale.title}</div>
      <div className="mt-3 rounded-md bg-white/10 px-3 py-1.5 text-xs text-white/60">
        {words.finale.took(GUIDE_TASKS.length, tookLabel(tookMs))}
      </div>
      <section className="mt-3 w-full rounded-lg bg-white/8 px-3 pt-2.5 pb-3">
        <h4 className="mb-2 text-xs font-semibold text-white/60">{words.finale.gift}</h4>
        <span className="flex flex-col items-center gap-1 text-xs text-white/80">
          <span className="grid size-12 place-items-center rounded-full bg-white">
            <BotAvatar bot={capped} size={36} animated={false} />
          </span>
          {strings().bot.outfit.items.gradCap}
        </span>
      </section>
      <p className="mt-3 text-xs text-white/60">{words.page.from(mainBot.name)}</p>
      <div className="mt-3.5 flex gap-2">
        <Pill onClick={onLookAround}>{words.finale.stay}</Pill>
        <Pill isPrimary onClick={onGraduate}>
          {words.finale.graduate}
        </Pill>
      </div>
    </>
  )
}

/** How much of the guide is done, filling up to this task; the check or the avatar sits in the middle. */
function ProgressRing({ count, isLight = false, children }: { count: number; isLight?: boolean; children: ReactNode }) {
  const offsetAt = (done: number) => RING_LENGTH * (1 - done / GUIDE_TASKS.length)
  return (
    <span className="relative grid size-16 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx={32}
          cy={32}
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          className="text-white/15"
        />
        <motion.circle
          cx={32}
          cy={32}
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          initial={{ strokeDashoffset: offsetAt(count - 1) }}
          animate={{ strokeDashoffset: offsetAt(count) }}
          transition={{ delay: 0.3, duration: 0.9, ease: EASE_SHARP }}
        />
      </svg>
      <span
        data-light={isLight || undefined}
        className="grid size-11 place-items-center rounded-full bg-white/10 text-white data-light:bg-white"
      >
        {children}
      </span>
    </span>
  )
}

function Sparks({ count }: { count: number }) {
  return (
    <span aria-hidden="true" className="absolute top-[54px] left-1/2">
      {Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * 2 * Math.PI
        const distance = 52 + (index % 3) * 16
        return (
          <motion.span
            key={angle}
            className="absolute -mt-[3px] -ml-[3px] size-1.5 rounded-sm"
            style={{ backgroundColor: SPARK_COLORS[index % SPARK_COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 1 }}
            animate={{ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, opacity: [1, 0], scale: 0.3 }}
            transition={{ duration: 0.9, delay: 0.3, ease: EASE_SHARP }}
          />
        )
      })}
    </span>
  )
}

function Pill({
  isPrimary = false,
  onClick,
  children,
}: {
  isPrimary?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      data-primary={isPrimary || undefined}
      onClick={onClick}
      className="inline-flex h-[30px] shrink-0 items-center rounded-full bg-white/12 px-3.5 text-sm whitespace-nowrap data-primary:bg-white data-primary:text-black"
    >
      {children}
    </button>
  )
}

import { motion } from 'motion/react'
import { useRef } from 'react'
import { type OnScreen, useFirstOnScreen } from '../ui/useFirstOnScreen'
import { useTopLayer } from '../ui/useTopLayer'
import type { CoachTarget } from './coach'

const TIP_GAP = 12
const TIP_MAX_WIDTH = 300

/** 带我去做: a pulsing ring round the next thing to click, and a line saying what to do with it. Drawn in the top layer,
 * so it rings a button inside an open dialog too; it never takes a click. */
export function CoachMark({ targets }: { targets: CoachTarget[] }) {
  const found = useFirstOnScreen(targets)
  const layerRef = useRef<HTMLDivElement>(null)
  const target = found && targets[found.index]
  useTopLayer(layerRef, target ? `${found.index}${target.selector}${target.text}` : '')
  if (!found || !target) return null
  const isRound = found.height <= 44
  const ring = { left: found.left - 4, top: found.top - 4, width: found.width + 8, height: found.height + 8 }
  return (
    <div
      ref={layerRef}
      popover="manual"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0"
    >
      <span
        data-round={isRound || undefined}
        className="group absolute rounded-xl ring-2 ring-accent data-round:rounded-full"
        style={ring}
      >
        <motion.span
          className="absolute inset-0 rounded-xl ring-2 ring-accent group-data-round:rounded-full"
          initial={{ opacity: 0.5, scale: 1 }}
          animate={{ opacity: 0, scale: 1.15 }}
          transition={{ duration: 1.4, ease: 'easeOut', repeat: Number.POSITIVE_INFINITY }}
        />
      </span>
      <motion.span
        key={target.tip}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute rounded-md bg-black px-3 py-1.5 text-sm text-white shadow-pop"
        style={{ ...placeTip(found), maxWidth: TIP_MAX_WIDTH }}
      >
        {target.tip}
      </motion.span>
    </div>
  )
}

/** Beside what sits at the left (the sidebar, a menu), else below it, or above when there is no room below. */
function placeTip(rect: OnScreen) {
  const centerX = rect.left + rect.width / 2
  const isBeside = rect.left < innerWidth * 0.35 && rect.left + rect.width + TIP_MAX_WIDTH + TIP_GAP * 2 < innerWidth
  if (isBeside)
    return { left: rect.left + rect.width + TIP_GAP + 4, top: rect.top + rect.height / 2, translate: '0 -50%' }
  const left = Math.min(Math.max(centerX, TIP_MAX_WIDTH / 2 + TIP_GAP), innerWidth - TIP_MAX_WIDTH / 2 - TIP_GAP)
  const isBelow = rect.top + rect.height + 60 < innerHeight
  return isBelow
    ? { left, top: rect.top + rect.height + TIP_GAP + 4, translate: '-50% 0' }
    : { left, top: rect.top - TIP_GAP - 4, translate: '-50% -100%' }
}

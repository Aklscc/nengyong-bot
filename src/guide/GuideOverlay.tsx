import { AnimatePresence } from 'motion/react'
import type { Bot } from '../../shared/bot'
import { CoachMark } from './CoachMark'
import type { CoachTarget } from './coach'
import { GuideReward } from './GuideReward'
import type { Guide, GuideTask } from './guideState'
import type { Reward } from './useGuide'

interface Props {
  guide: Guide
  reward: Reward | null
  coach: CoachTarget[]
  mainBot: Bot
  left: number
  right: number
  onDismiss: () => void
  onNext: (task: GuideTask) => void
  onLookAround: () => void
  onGraduate: () => void
}

/** What 新手指引 lays over the app: the card of a task just done above the chat, or the coach mark of the one under way. */
export function GuideOverlay({ guide, reward, coach, mainBot, left, right, ...actions }: Props) {
  return (
    <>
      <div className="pointer-events-none fixed top-3 z-30 flex justify-center" style={{ left, right }}>
        <AnimatePresence>
          {reward && <GuideReward key={reward.id} reward={reward} guide={guide} mainBot={mainBot} {...actions} />}
        </AnimatePresence>
      </div>
      {!reward && coach.length > 0 && <CoachMark targets={coach} />}
    </>
  )
}

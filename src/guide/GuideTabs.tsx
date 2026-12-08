import { motion } from 'motion/react'
import { strings } from '../../shared/strings'
import { SPRING } from '../ui/motion'
import { Segmented } from '../ui/Segmented'
import { GUIDE_TASKS } from './guideState'

export type MainPage = 'chat' | 'guide'

interface Props {
  mainName: string
  done: number
  page: MainPage
  onPage: (page: MainPage) => void
}

/** The main bot's two pages until the user graduates: its chat, and 新手指引 with how far it got. */
export function GuideTabs({ mainName, done, page, onPage }: Props) {
  const words = strings().guide.tabs
  const options = [
    { id: 'chat', label: words.chat, icon: 'chat' },
    { id: 'guide', label: words.guide, badge: <GuideCount done={done} /> },
  ] as const
  return (
    <div data-guide="main-tabs" className="no-drag absolute top-3 left-4 z-[3]">
      <Segmented label={words.label(mainName)} options={options} value={page} onChange={onPage} />
    </div>
  )
}

/** "3/7": on the guide's tab and on the main bot's tile in the sidebar; it pops each time it goes up. */
export function GuideCount({ done }: { done: number }) {
  return (
    <motion.span
      key={done}
      initial={{ scale: 1.25 }}
      animate={{ scale: 1 }}
      transition={SPRING}
      className="rounded-full bg-surface px-1.5 text-xs leading-[18px] text-soft tabular-nums shadow-ring"
    >
      {done}/{GUIDE_TASKS.length}
    </motion.span>
  )
}

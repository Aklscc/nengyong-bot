import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { type ReactNode, useRef } from 'react'
import { EASE_SHARP } from '../ui/motion'
import { useElementSize } from '../ui/useElementSize'

const PAGE_SECONDS = 0.25
const PAGE_LEAVING_SECONDS = 0.15
const PAGE_SHIFT_PX = 48
const HEIGHT_TRANSITION = `height ${PAGE_SECONDS}s var(--ease-sharp)`

interface Props {
  page: string // a new value is a new page
  side: 'left' | 'right' // where it comes in from: left going back, right going on
  children: ReactNode
}

/** The page a dialog that steps through a flow is on: the next slides in from its side, the height following along. */
export function DialogPages({ page, side, children }: Props) {
  const pageRef = useRef<HTMLDivElement>(null)
  const size = useElementSize(pageRef)

  return (
    <div
      className="relative overflow-hidden"
      style={size ? { height: size.height, transition: size.previous ? HEIGHT_TRANSITION : undefined } : undefined}
    >
      <div ref={pageRef} className="absolute inset-x-0 top-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <Page key={page} side={side}>
            {children}
          </Page>
        </AnimatePresence>
      </div>
    </div>
  )
}

// a page on its way out stays on screen a moment; clicking it then would act twice, so it takes no input
function Page({ side, children }: { side: 'left' | 'right'; children: ReactNode }) {
  const isPresent = useIsPresent()
  const away = { opacity: 0, x: side === 'left' ? -PAGE_SHIFT_PX : PAGE_SHIFT_PX }
  return (
    <motion.div
      inert={!isPresent}
      initial={away}
      animate={{ opacity: 1, x: 0 }}
      exit={{ ...away, transition: { duration: PAGE_LEAVING_SECONDS, ease: EASE_SHARP } }}
      transition={{ duration: PAGE_SECONDS, ease: EASE_SHARP }}
    >
      {children}
    </motion.div>
  )
}

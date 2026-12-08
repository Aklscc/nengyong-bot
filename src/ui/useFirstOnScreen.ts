import { useEffect, useEffectEvent, useState } from 'react'

/** An element to look for: the first one matching `selector` whose text includes `text`. */
interface Sought {
  selector: string
  text?: string
}

export interface OnScreen {
  index: number
  left: number
  top: number
  width: number
  height: number
}

/** Follows, frame by frame, the first of `sought` that is on screen; null while none is. */
export function useFirstOnScreen(sought: Sought[]): OnScreen | null {
  const [found, setFound] = useState<OnScreen | null>(null)
  const locate = useEffectEvent(() => firstOnScreen(sought))
  const isSeeking = sought.length > 0

  useEffect(() => {
    if (!isSeeking) return
    let frame = 0
    const follow = () => {
      const next = locate()
      setFound((current) => (isSame(current, next) ? current : next))
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [isSeeking])

  return isSeeking ? found : null
}

function firstOnScreen(sought: Sought[]): OnScreen | null {
  for (const [index, { selector, text }] of sought.entries()) {
    for (const element of document.querySelectorAll(selector)) {
      if (text !== undefined && !element.textContent?.includes(text)) continue
      const rect = element.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0)
        return { index, left: rect.left, top: rect.top, width: rect.width, height: rect.height }
    }
  }
  return null
}

const isSame = (one: OnScreen | null, other: OnScreen | null) =>
  one === other ||
  (one !== null &&
    other !== null &&
    one.index === other.index &&
    one.left === other.left &&
    one.top === other.top &&
    one.width === other.width &&
    one.height === other.height)

import { type RefObject, useLayoutEffect } from 'react'

/** Shows `ref` (a `popover="manual"` element) in the browser's top layer, above any open dialog, and lifts it to the
 * top again whenever `key` changes: the top layer stacks in the order things were shown. */
export function useTopLayer(ref: RefObject<HTMLElement | null>, key: string) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: key is the trigger: a new target may sit in a dialog shown since
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || typeof element.showPopover !== 'function') return
    if (element.matches(':popover-open')) element.hidePopover()
    element.showPopover()
  }, [ref, key])
}

import type { ReactNode } from 'react'
import { Dialog } from '../ui/Dialog'

interface Props {
  title: string
  isBehind: boolean // a flow or a skill is open in a sheet over it
  onClose: () => void
  children: ReactNode
}

/** The bot's panel on a phone: a sheet over the lower part of the screen; a tap above it closes it. */
export function PhoneSheet({ title, isBehind, onClose, children }: Props) {
  return (
    <Dialog
      labelledBy="phone-sheet-title"
      onClose={onClose}
      sheet={isBehind ? 'behind' : 'front'}
      className="mx-0 mt-auto mb-0 flex h-[88dvh] max-h-none w-full max-w-none flex-col overflow-hidden rounded-t-2xl bg-canvas"
    >
      <h2 id="phone-sheet-title" className="sr-only">
        {title}
      </h2>
      <div className="min-h-0 flex-1">{children}</div>
    </Dialog>
  )
}

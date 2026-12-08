import type { ReactNode } from 'react'
import { strings } from '../../shared/strings'
import { BackButton } from './BackButton'
import { Dialog } from './Dialog'
import { IconButton } from './IconButton'
import { useWindowWidth } from './useWindowWidth'

const SHEET_BELOW_PX = 640 // Tailwind's sm breakpoint, where the max-sm: classes below take over

interface Props {
  title: string // over the list: whose these are
  list: ReactNode | null // the items, each a button that shows it; null: the item alone, in a narrower dialog
  listName: string // what the list holds, on a phone's way back to it
  backLabel: string
  isListShown: boolean // on a phone, the list in place of the item
  onShowList: () => void
  heading: string // the item shown
  facts: string // a line about it under its name
  tools?: ReactNode // how to look at it, beside its name
  actions: ReactNode // what to do with it: at the top right, on a phone at the bottom
  onClose: () => void
  children: ReactNode // the item; it scrolls on its own
}

/**
 * A list on the left and the item picked from it on the right, over the whole app; or the item alone.
 * On a phone a sheet instead, holding one of the two at a time: the item first, the list a step back.
 */
export function ListDetailDialog({
  title,
  list,
  listName,
  backLabel,
  isListShown,
  onShowList,
  heading,
  facts,
  tools,
  actions,
  onClose,
  children,
}: Props) {
  const isSheet = useWindowWidth() < SHEET_BELOW_PX
  return (
    <Dialog
      labelledBy={list ? 'list-detail-title' : 'list-detail-heading'}
      onClose={onClose}
      sheet={isSheet ? 'front' : undefined}
      className="flex h-[min(760px,90vh)] w-[min(1100px,94vw)] has-[nav[hidden]]:w-[min(760px,94vw)] overflow-hidden rounded-2xl bg-surface max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:h-[88dvh] max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:flex-col max-sm:rounded-b-none max-sm:bg-canvas"
    >
      <nav
        aria-labelledby="list-detail-title"
        hidden={!list}
        data-shown={isListShown}
        className="flex w-[240px] shrink-0 flex-col border-r border-line bg-canvas max-sm:min-h-0 max-sm:w-full max-sm:flex-1 max-sm:border-0 max-sm:data-[shown=false]:hidden"
      >
        <h2
          id="list-detail-title"
          className="truncate px-5 pt-5 pb-3 text-md font-semibold max-sm:pt-1.5 max-sm:pr-14 max-sm:text-xl"
        >
          {title}
        </h2>
        <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-3">{list}</div>
      </nav>
      <section
        aria-label={heading}
        data-shown={!isListShown}
        className="grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)] max-sm:grid-cols-1 max-sm:grid-rows-[auto_minmax(0,1fr)_auto] max-sm:data-[shown=false]:hidden"
      >
        <header className="col-start-1 row-start-1 flex min-w-0 items-center gap-3 border-b border-line py-3 pl-6 max-sm:flex-col max-sm:items-stretch max-sm:gap-2 max-sm:border-0 max-sm:px-4.5 max-sm:pt-0">
          <span hidden={!list} className="text-soft sm:hidden">
            <BackButton label={backLabel} onClick={onShowList}>
              {listName}
            </BackButton>
          </span>
          <span className="min-w-0 flex-1">
            <h3
              id="list-detail-heading"
              className="truncate text-md font-semibold max-sm:text-xl max-sm:break-all max-sm:whitespace-normal"
            >
              {heading}
            </h3>
            <p className="truncate text-xs text-muted max-sm:mt-0.5 max-sm:text-sm">{facts}</p>
          </span>
          {tools}
        </header>
        <div className="col-start-2 row-start-1 flex items-center gap-2 border-b border-line pr-14 pl-2 max-sm:col-start-1 max-sm:row-start-3 max-sm:border-t max-sm:border-b-0 max-sm:px-4 max-sm:pt-2.5 max-sm:pb-[max(10px,env(safe-area-inset-bottom))] max-sm:[&>*]:flex-1">
          {actions}
        </div>
        <div className="col-span-2 row-start-2 min-h-0 overflow-y-auto max-sm:col-span-1">{children}</div>
      </section>
      <IconButton
        icon="close"
        label={strings().ui.close}
        onClick={onClose}
        className="absolute top-3.5 right-3.5 max-sm:top-[18px] max-sm:right-2"
      />
    </Dialog>
  )
}

/** A button among a ListDetailDialog's actions. */
export function DetailAction({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-8 shrink-0 rounded-full bg-bubble px-3.5 text-sm max-sm:h-10 max-sm:text-md"
    >
      {children}
    </button>
  )
}

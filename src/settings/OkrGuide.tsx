import { strings } from '../../shared/strings'
import { Button, PrimaryButton } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { IconButton } from '../ui/IconButton'

interface Props {
  isOkrOn: boolean
  onTurnOn: () => void
  onClose: () => void
}

/** What OKR mode is for and what it does, step by step; offers to turn it on while it is off. */
export function OkrGuide({ isOkrOn, onTurnOn, onClose }: Props) {
  const words = strings().settings.general.okrGuide
  return (
    <Dialog labelledBy="okr-guide-title" onClose={onClose} className="w-[440px] rounded-2xl bg-canvas">
      <header className="flex items-center gap-2.5 pt-4 pr-3 pl-5">
        <h2 id="okr-guide-title" className="flex-1 text-lg font-semibold">
          {words.title}
        </h2>
        <IconButton icon="close" label={strings().ui.close} onClick={onClose} />
      </header>
      <div className="flex flex-col gap-4 px-5 pt-2">
        <p className="text-md leading-relaxed text-soft">{words.intro}</p>
        <ol className="flex flex-col gap-3">
          {words.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-bubble text-xs font-semibold">
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-md text-ink">{step.title}</span>
                <small className="text-sm leading-normal text-soft">{step.text}</small>
              </span>
            </li>
          ))}
        </ol>
        <p className="rounded-md bg-bubble px-3 py-2.5 text-xs leading-relaxed text-soft">{words.note}</p>
      </div>
      <footer className="flex justify-end gap-2 px-5 py-4">
        {isOkrOn ? (
          <PrimaryButton onClick={onClose}>{words.gotIt}</PrimaryButton>
        ) : (
          <>
            <Button onClick={onClose}>{words.notNow}</Button>
            <PrimaryButton
              onClick={() => {
                onTurnOn()
                onClose()
              }}
            >
              {words.turnOn}
            </PrimaryButton>
          </>
        )}
      </footer>
    </Dialog>
  )
}

import { useState } from 'react'
import type { DutyOffer, DutyPlan, Okr } from '../../shared/duty'
import { cycleLabel, cycleRange } from '../../shared/okrCycle'
import { strings } from '../../shared/strings'
import { ObjectiveTag } from '../bot/OkrParts'
import { ipcErrorMessage } from '../ipcErrorMessage'
import { Switch } from '../ui/Switch'
import { AskButton } from './AskButton'

interface Props {
  offer: DutyOffer
  accent?: string // the colour of the user's bubbles
  onAnswer?: (isAccepted: boolean, isReviewOn: boolean) => Promise<void> // absent on a device: the card says where to decide
}

/**
 * The duty a bot proposes, opened from the island: why it is there, what it does, what it leaves to others, and its OKR with
 * the weekly review, which the user can switch before agreeing. Only the user's click changes the duty.
 */
export function DutyOfferCard({ offer, accent, onAnswer }: Props) {
  const words = strings().bot.duty
  const [isSending, setIsSending] = useState(false)
  const [isReviewOn, setIsReviewOn] = useState(offer.isReviewOn)
  const [error, setError] = useState<string | null>(null)
  const send = async (isAccepted: boolean) => {
    if (!onAnswer) return
    setIsSending(true)
    setError(null)
    try {
      await onAnswer(isAccepted, isReviewOn)
    } catch (failure) {
      setError(words.offer.failed(ipcErrorMessage(failure)))
    }
    setIsSending(false)
  }
  const { okr } = offer.plan
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-5">
        <div className="max-w-[640px]">
          <PlanItems plan={offer.plan} />
          {okr && <OkrItems okr={okr} />}
          {offer.changes.length > 0 && <Chips label={words.offer.changes} items={offer.changes} />}
          {okr && (
            <div className="mt-4 flex items-center gap-3 rounded-lg px-3.5 py-3 shadow-ring">
              <span className="flex min-w-0 flex-1 flex-col leading-[1.4]">
                <span className="text-md">{strings().bot.okr.review}</span>
                <small className="text-sm text-soft">
                  {isReviewOn ? strings().bot.okr.reviewOn : strings().bot.okr.reviewOff}
                </small>
              </span>
              {onAnswer && <Switch label={strings().bot.okr.review} isOn={isReviewOn} onChange={setIsReviewOn} />}
            </div>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="px-6 pb-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex shrink-0 items-center gap-2 border-t border-line py-3 pr-3.5 pl-6">
        <small className="flex-1 text-xs text-muted">{strings().chat.asks.yoursToDecide}</small>
        {onAnswer ? (
          <>
            <AskButton accent={accent} isLarge disabled={isSending} onClick={() => send(false)}>
              {words.offer.decline}
            </AskButton>
            <AskButton accent={accent} isLarge isPrimary disabled={isSending} onClick={() => send(true)}>
              {words.offer.accept}
            </AskButton>
          </>
        ) : (
          <span className="text-sm text-muted">{words.offer.onComputer}</span>
        )}
      </div>
    </>
  )
}

/** Why the bot is there, each thing it does and when, and whose the rest is. */
function PlanItems({ plan }: { plan: DutyPlan }) {
  const words = strings().bot.duty
  return (
    <>
      <small className="mb-1.5 block text-xs text-muted">{words.purpose}</small>
      <p className="rounded-lg bg-canvas px-4 py-3 text-md font-medium shadow-ring">{plan.purpose}</p>
      {plan.responsibilities.length > 0 && (
        <>
          <small className="mt-5 mb-1.5 block text-xs text-muted">{words.responsibilities}</small>
          <ul
            aria-label={words.responsibilities}
            className="grid grid-cols-[fit-content(40%)_minmax(0,1fr)] gap-x-3 gap-y-2.5"
          >
            {plan.responsibilities.map(({ when, what, how }) => (
              <li key={`${when}-${what}`} className="col-span-2 grid grid-cols-subgrid text-sm leading-normal">
                <span className="text-muted">{when}</span>
                <span>
                  {what}
                  <small className="block text-xs text-muted">{how}</small>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {plan.outOfScope.length > 0 && (
        <Chips
          label={words.outOfScope}
          items={plan.outOfScope.map(({ what, owner }) => (owner ? words.boundary(what, owner) : what))}
        />
      )}
    </>
  )
}

/** The cycle and its size, each objective with its key results, then what the user is to do for them once agreed. */
function OkrItems({ okr }: { okr: Okr }) {
  const words = strings().bot.okr
  const keyResults = okr.objectives.flatMap((objective, objectiveIndex) =>
    objective.keyResults.map((keyResult, index) => ({ ...keyResult, objectiveNumber: objectiveIndex + 1, index })),
  )
  const asks = keyResults.flatMap((keyResult) => (keyResult.ask ? [{ ...keyResult, ask: keyResult.ask }] : []))
  return (
    <section aria-label={words.title} className="mt-6 border-t border-line pt-4">
      <p className="text-sm text-soft">
        {words.offer.summary(cycleLabel(okr.cycle), cycleRange(okr.cycle), okr.objectives.length, keyResults.length)}
      </p>
      {okr.objectives.map((objective, objectiveIndex) => (
        <section key={objective.id} aria-label={objective.name} className="mt-4">
          <h6 className="flex items-center gap-2 text-md font-semibold">
            <ObjectiveTag number={objectiveIndex + 1} />
            {objective.name}
          </h6>
          <ul className="mt-2 flex flex-col gap-2.5">
            {objective.keyResults.map((keyResult, index) => (
              <li key={keyResult.text} className="grid grid-cols-[28px_minmax(0,1fr)] gap-2 text-sm leading-normal">
                <span className="text-xs leading-5 font-semibold text-muted">{words.keyResult(index + 1)}</span>
                <span>
                  {keyResult.text}
                  <small className="block text-xs text-muted">
                    {keyResult.window} · {keyResult.source}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {asks.length > 0 && (
        <>
          <small className="mt-5 mb-1.5 block text-xs text-muted">{words.offer.yourPart}</small>
          <ul aria-label={words.offer.yourPart} className="flex flex-col gap-2.5">
            {asks.map((keyResult) => (
              <li key={`${keyResult.objectiveNumber}-${keyResult.index}`} className="text-sm leading-normal">
                {keyResult.ask}
                <small className="block text-xs text-muted">
                  {words.offer.askFor(keyResult.objectiveNumber, keyResult.index + 1, keyResult.text)}
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-4 text-xs text-muted">{words.offer.cycleHint}</p>
    </section>
  )
}

function Chips({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="mt-5 flex flex-wrap items-baseline gap-2 text-sm text-soft">
      <small className="text-xs text-muted">{label}</small>
      {items.map((item) => (
        <span key={item} className="rounded-full bg-bubble px-2.5 py-0.5 text-xs">
          {item}
        </span>
      ))}
    </div>
  )
}

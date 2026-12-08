import type { Verdict } from '../../shared/duty'
import { strings } from '../../shared/strings'

/** A key result's state in its fixed colour, whatever the bot's: on track green, at risk orange, behind red, met blue. */
export function VerdictLabel({ verdict, children }: { verdict: Verdict; children?: string }) {
  return (
    <span
      data-verdict={verdict}
      className="inline-flex shrink-0 items-center gap-1.5 text-sm whitespace-nowrap text-on-track data-[verdict=atRisk]:text-warning data-[verdict=behind]:text-danger data-[verdict=met]:text-accent"
    >
      <VerdictDot verdict={verdict} />
      {children ?? strings().bot.okr.verdicts[verdict]}
    </span>
  )
}

/** The dot of a VerdictLabel alone; grey for a key result never reported. */
export function VerdictDot({ verdict }: { verdict: Verdict | undefined }) {
  return (
    <span
      data-verdict={verdict}
      className="size-1.5 shrink-0 rounded-full bg-hover data-[verdict=atRisk]:bg-warning data-[verdict=behind]:bg-danger data-[verdict=met]:bg-accent data-[verdict=onTrack]:bg-on-track"
    />
  )
}

/** How far an OKR or key result has come; `elapsed`: how much of its cycle has gone by, marked on the bar. */
export function OkrBar({ ratio, elapsed, verdict }: { ratio: number; elapsed?: number; verdict?: Verdict }) {
  return (
    <span className="relative block h-1.5 min-w-0 flex-1 rounded-full bg-bubble">
      <span
        data-verdict={verdict}
        style={{ width: percent(ratio) }}
        className="block h-full rounded-full bg-accent data-[verdict=atRisk]:bg-warning data-[verdict=behind]:bg-danger data-[verdict=onTrack]:bg-on-track"
      />
      {elapsed !== undefined && (
        <span
          style={{ left: percent(elapsed) }}
          className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-ink"
        />
      )}
    </span>
  )
}

/** O1: an objective's number, in the OKR's one colour. */
export function ObjectiveTag({ number }: { number: number }) {
  return (
    <span className="shrink-0 rounded-sm bg-accent/12 px-1.5 text-xs leading-5 font-semibold text-accent">
      {strings().bot.okr.objective(number)}
    </span>
  )
}

export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`

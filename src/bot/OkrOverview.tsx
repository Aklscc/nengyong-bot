import type { RoutineView } from '../../shared/bridge'
import { latestReport, type Okr, okrRatio, type Verdict } from '../../shared/duty'
import { cycleProgress } from '../../shared/okrCycle'
import { strings } from '../../shared/strings'
import { Switch } from '../ui/Switch'
import type { DutyPage } from './DutyDialog'
import { ObjectiveTag, OkrBar, percent, VerdictLabel } from './OkrParts'
import { PanelCard } from './PanelCard'

const VERDICTS: Verdict[] = ['onTrack', 'atRisk', 'behind', 'met']

interface Props {
  okr: Okr
  routines: RoutineView[]
  reviewId: string | undefined // the duty's weekly review, made the first time it was turned on
  now: number
  onShow: (page: DutyPage) => void
  onReview?: (isOn: boolean) => void // absent on a device
}

/** The OKR at a glance: how far it has come against the time gone by, each key result on a row, and the weekly review. */
export function OkrOverview({ okr, routines, reviewId, now, onShow, onReview }: Props) {
  const words = strings().bot.okr
  const ratio = okrRatio(okr)
  const elapsed = cycleProgress(okr.cycle, now)
  const verdicts = okr.objectives.flatMap((objective) =>
    objective.keyResults.flatMap((keyResult) => latestReport(keyResult)?.verdict ?? []),
  )
  const isReviewOn = routines.some((routine) => routine.id === reviewId && routine.isEnabled)
  return (
    <div className="flex max-w-[680px] flex-col px-6 pt-4 pb-8 max-sm:px-4.5">
      <PanelCard className="flex flex-col gap-3 px-4 pt-3.5 pb-3">
        <span className="flex items-baseline gap-2">
          <b className="text-2xl leading-none font-semibold tabular-nums">{percent(ratio)}</b>
          <small className="text-sm text-soft">{words.overall}</small>
          <small className="ml-auto text-xs text-muted">{words.timeMarker(percent(elapsed))}</small>
        </span>
        <span className="flex">
          <OkrBar ratio={ratio} elapsed={elapsed} />
        </span>
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {VERDICTS.map((verdict) => (
            <VerdictLabel key={verdict} verdict={verdict}>
              {words.verdictCount(verdicts.filter((each) => each === verdict).length, words.verdicts[verdict])}
            </VerdictLabel>
          ))}
        </span>
      </PanelCard>
      {okr.objectives.map((objective, objectiveIndex) => (
        <section key={objective.id} aria-label={objective.name}>
          <h5 className="flex items-center gap-2 pt-[18px] pb-2 text-md text-ink">
            <ObjectiveTag number={objectiveIndex + 1} />
            <span className="min-w-0 flex-1 truncate">{objective.name}</span>
            <span className="text-sm text-muted tabular-nums">
              {percent(okrRatio({ cycle: okr.cycle, objectives: [objective] }))}
            </span>
          </h5>
          <PanelCard>
            <ul className="p-1">
              {objective.keyResults.map((keyResult, index) => {
                const report = latestReport(keyResult)
                return (
                  <li key={keyResult.text}>
                    <button
                      type="button"
                      onClick={() => onShow({ kind: 'key-result', objectiveId: objective.id, index })}
                      className="grid w-full grid-cols-[28px_minmax(0,1fr)_auto_64px] items-center gap-2 rounded-md p-2 text-left"
                    >
                      <span className="text-xs font-semibold text-muted">{words.keyResult(index + 1)}</span>
                      <span className="truncate text-md text-ink">{keyResult.text}</span>
                      <span className="text-sm text-soft tabular-nums">{report?.text}</span>
                      {report ? (
                        <VerdictLabel verdict={report.verdict} />
                      ) : (
                        <span className="text-sm text-muted">{words.noReportShort}</span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </PanelCard>
        </section>
      ))}
      <PanelCard className="mt-5 flex items-center gap-3 p-3 leading-[1.4]">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-md text-ink">{words.review}</span>
          <small className="text-sm text-soft">{isReviewOn ? words.reviewOn : words.reviewOff}</small>
        </span>
        {onReview && <Switch label={words.review} isOn={isReviewOn} onChange={onReview} />}
      </PanelCard>
    </div>
  )
}

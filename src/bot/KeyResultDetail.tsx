import { type KeyResult, latestReport } from '../../shared/duty'
import { strings } from '../../shared/strings'
import { dateLabel, dateTimeLabel } from '../timeLabel'
import { OkrBar, percent, VerdictDot, VerdictLabel } from './OkrParts'
import { PanelCard, PanelSectionTitle } from './PanelCard'

/** One key result: where it stands, how it is counted and from what, what the user is to do for it, and each report since. */
export function KeyResultDetail({ keyResult }: { keyResult: KeyResult }) {
  const words = strings().bot.okr
  const report = latestReport(keyResult)
  const reports = keyResult.reports.map((each, index) => {
    const previous = keyResult.reports[index - 1]
    const turn = previous ? words.turnedTo(words.verdicts[each.verdict]) : words.verdicts[each.verdict]
    return { ...each, turn: each.verdict === previous?.verdict ? undefined : turn }
  })
  return (
    <div className="flex max-w-[680px] flex-col px-6 pt-4 pb-8 max-sm:px-4.5">
      <PanelCard className="flex flex-col gap-3 px-4 pt-3.5">
        <span className="flex items-baseline gap-3">
          <b className="min-w-0 flex-1 text-xl font-semibold">{report?.text ?? words.noReport}</b>
          {report && <VerdictLabel verdict={report.verdict} />}
        </span>
        {report && (
          <span className="flex items-center gap-3">
            <OkrBar ratio={report.ratio} verdict={report.verdict} />
            <span className="text-sm text-soft tabular-nums">{percent(report.ratio)}</span>
          </span>
        )}
        <dl className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-line py-3 text-sm leading-normal">
          <dt className="text-muted">{words.measure}</dt>
          <dd className="text-ink">{keyResult.window}</dd>
          <dt className="text-muted">{words.source}</dt>
          <dd className="text-ink">{keyResult.source}</dd>
          {keyResult.ask && (
            <>
              <dt className="text-muted">{words.ask}</dt>
              <dd className="text-ink">{keyResult.ask}</dd>
            </>
          )}
          <dt className="text-muted">{words.lastReport}</dt>
          <dd className="text-ink">{report ? dateTimeLabel(report.at) : words.noReportShort}</dd>
        </dl>
      </PanelCard>
      {reports.length > 0 && (
        <>
          <PanelSectionTitle>{words.progress}</PanelSectionTitle>
          <ol aria-label={words.progress} className="grid grid-cols-[10px_max-content_minmax(0,1fr)] gap-x-3 gap-y-4">
            {reports.toReversed().map((each) => (
              <li key={each.at} className="col-span-3 grid grid-cols-subgrid items-baseline">
                <VerdictDot verdict={each.turn ? each.verdict : undefined} />
                <time className="text-sm text-muted tabular-nums">{dateLabel(each.at)}</time>
                <span className="flex flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2 text-md text-ink">
                    {each.text}
                    {each.turn && <VerdictLabel verdict={each.verdict}>{each.turn}</VerdictLabel>}
                  </span>
                  {each.note && <small className="text-sm text-soft">{each.note}</small>}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}

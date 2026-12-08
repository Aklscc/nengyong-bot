import { useState } from 'react'
import type { Bot } from '../../shared/bot'
import type { RoutineView } from '../../shared/bridge'
import { type Duty, type KeyResult, latestReport, type Objective, type Okr, okrRatio } from '../../shared/duty'
import { cycleLabel, cycleRange, daysLeft } from '../../shared/okrCycle'
import { strings } from '../../shared/strings'
import { ELAPSED_REFRESH_MS } from '../elapsedLabel'
import { Icon, type IconName } from '../ui/Icon'
import { DetailAction, ListDetailDialog } from '../ui/ListDetailDialog'
import { useNow } from '../ui/useNow'
import { DutyDetail } from './DutyDetail'
import { KeyResultDetail } from './KeyResultDetail'
import { OkrOverview } from './OkrOverview'
import { ObjectiveTag, percent, VerdictDot } from './OkrParts'

/** What the duty dialog shows: the duty itself, its OKR at a glance, or one key result. */
export type DutyPage =
  | { kind: 'duty' }
  | { kind: 'overview' }
  | { kind: 'key-result'; objectiveId: string; index: number }

interface Props {
  bot: Bot
  bots: Bot[] // the ones a boundary may hand work to
  duty: Duty
  routines: RoutineView[] // its weekly review is one of them
  isOkrOn: boolean
  page: DutyPage // the one to show first
  onFill: (text: string) => void // closes the dialog and puts the text in the bot's message box
  onReview?: (isOn: boolean) => void // absent on a device: the review is switched on the computer
  onClose: () => void
}

/**
 * A bot's duty over the app. While OKR mode is on and it has an OKR, the list on the left holds the duty, the OKR at a
 * glance and each key result under its objective; with the duty alone, there is no list.
 */
export function DutyDialog({ bot, bots, duty, routines, isOkrOn, page, onFill, onReview, onClose }: Props) {
  const words = strings().bot.duty
  const [picked, setPicked] = useState(page)
  const [isListShown, setIsListShown] = useState(false)
  const now = useNow(ELAPSED_REFRESH_MS)
  const okr = isOkrOn ? duty.okr : undefined
  const shown = shownOf(picked, okr)
  const show = (next: DutyPage) => {
    setPicked(next)
    setIsListShown(false)
  }
  const view = viewOf(shown, { duty, bots, routines, now, onShow: show, onReview })
  return (
    <ListDetailDialog
      title={words.dialogTitle(bot.name)}
      list={okr ? <DutyNav duty={duty} okr={okr} current={shown} onShow={show} /> : null}
      listName={words.title}
      backLabel={words.back}
      isListShown={isListShown}
      onShowList={() => setIsListShown(true)}
      heading={view.heading}
      facts={view.facts}
      actions={<DetailAction onClick={() => onFill(view.fill)}>{words.editInChat}</DetailAction>}
      onClose={onClose}
    >
      {view.body}
    </ListDetailDialog>
  )
}

/** A page that can be shown: the duty when the OKR or the key result asked for is not there, as when OKR mode is off. */
type Shown =
  | { kind: 'duty' }
  | { kind: 'overview'; okr: Okr }
  | {
      kind: 'key-result'
      objectiveId: string
      index: number
      objective: Objective
      objectiveNumber: number
      keyResult: KeyResult
    }

function shownOf(page: DutyPage, okr: Okr | undefined): Shown {
  if (!okr || page.kind === 'duty') return { kind: 'duty' }
  if (page.kind === 'overview') return { kind: 'overview', okr }
  const objectiveIndex = okr.objectives.findIndex((objective) => objective.id === page.objectiveId)
  const objective = okr.objectives[objectiveIndex]
  const keyResult = objective?.keyResults[page.index]
  if (!keyResult) return { kind: 'duty' }
  return { ...page, objective, objectiveNumber: objectiveIndex + 1, keyResult }
}

interface ViewContext {
  duty: Duty
  bots: Bot[]
  routines: RoutineView[]
  now: number
  onShow: (page: DutyPage) => void
  onReview?: (isOn: boolean) => void
}

/** The shown page's name, a line about it, what 在聊天里改 puts in the box, and the page itself. */
function viewOf(shown: Shown, { duty, bots, routines, now, onShow, onReview }: ViewContext) {
  const words = strings().bot.duty
  const okrWords = strings().bot.okr
  switch (shown.kind) {
    case 'duty':
      return {
        heading: words.title,
        facts: words.version(duty.version),
        fill: words.adjustStarter,
        body: <DutyDetail duty={duty} bots={bots} />,
      }
    case 'overview': {
      const { okr } = shown
      return {
        heading: okrWords.heading(cycleLabel(okr.cycle)),
        facts: okrWords.facts(cycleRange(okr.cycle), daysLeft(okr.cycle, now)),
        fill: okrWords.editStarter,
        body: (
          <OkrOverview
            okr={okr}
            routines={routines}
            reviewId={duty.reviewRoutineId}
            now={now}
            onShow={onShow}
            onReview={onReview}
          />
        ),
      }
    }
    case 'key-result': {
      const { objective, objectiveNumber, keyResult, index } = shown
      return {
        heading: `${okrWords.keyResult(index + 1)} ${keyResult.text}`,
        facts: `${okrWords.objective(objectiveNumber)} ${objective.name}`,
        fill: okrWords.aboutKeyResult(objectiveNumber, index + 1, keyResult.text),
        body: <KeyResultDetail key={`${objective.id}-${index}`} keyResult={keyResult} />,
      }
    }
    default:
      return shown satisfies never
  }
}

interface NavProps {
  duty: Duty
  okr: Okr
  current: Shown
  onShow: (page: DutyPage) => void
}

/** The duty, then the OKR: at a glance, and each key result indented under its objective with a dot for its state. */
function DutyNav({ duty, okr, current, onShow }: NavProps) {
  const words = strings().bot.duty
  const okrWords = strings().bot.okr
  return (
    <>
      <NavRow
        icon="doc"
        label={words.title}
        value={words.version(duty.version)}
        isCurrent={current.kind === 'duty'}
        onClick={() => onShow({ kind: 'duty' })}
      />
      <h3 className="px-2 pt-4 pb-1.5 text-xs text-muted">{okrWords.heading(cycleLabel(okr.cycle))}</h3>
      <NavRow
        icon="chart"
        label={okrWords.overview}
        value={percent(okrRatio(okr))}
        isCurrent={current.kind === 'overview'}
        onClick={() => onShow({ kind: 'overview' })}
      />
      {okr.objectives.map((objective, objectiveIndex) => (
        <section key={objective.id} aria-label={objective.name}>
          <h4 className="flex items-center gap-2 px-2 pt-3 pb-1 text-sm text-soft">
            <ObjectiveTag number={objectiveIndex + 1} />
            <span className="truncate">{objective.name}</span>
          </h4>
          {objective.keyResults.map((keyResult, index) => (
            <button
              key={keyResult.text}
              type="button"
              aria-current={
                current.kind === 'key-result' && current.objectiveId === objective.id && current.index === index
              }
              onClick={() => onShow({ kind: 'key-result', objectiveId: objective.id, index })}
              className="flex h-8 w-full items-center gap-2 rounded-sm pr-2 pl-[42px] text-left text-sm aria-current:bg-hover max-sm:h-11 max-sm:text-md"
            >
              <span className="w-6 shrink-0 text-xs font-semibold text-muted">{okrWords.keyResult(index + 1)}</span>
              <span className="min-w-0 flex-1 truncate">{keyResult.text}</span>
              <VerdictDot verdict={latestReport(keyResult)?.verdict} />
            </button>
          ))}
        </section>
      ))}
    </>
  )
}

interface NavRowProps {
  icon: IconName
  label: string
  value: string
  isCurrent: boolean
  onClick: () => void
}

function NavRow({ icon, label, value, isCurrent, onClick }: NavRowProps) {
  return (
    <button
      type="button"
      aria-current={isCurrent}
      onClick={onClick}
      className="flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left text-sm aria-current:bg-hover max-sm:h-11 max-sm:text-md"
    >
      <span className="text-soft">
        <Icon name={icon} size={15} />
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="shrink-0 text-xs text-muted tabular-nums">{value}</span>
    </button>
  )
}

import { useState } from 'react'
import { isUnfinished, type TaskView } from '../../shared/bridge'
import type { Flow } from '../../shared/flow'
import { strings } from '../../shared/strings'
import { ELAPSED_REFRESH_MS } from '../elapsedLabel'
import { useNavigation } from '../NavigationContext'
import { taskProgressLabel } from '../taskProgressLabel'
import { dateTimeLabel } from '../timeLabel'
import { Icon } from '../ui/Icon'
import { DetailAction, ListDetailDialog } from '../ui/ListDetailDialog'
import { useNow } from '../ui/useNow'
import { PanelCard, PanelSectionTitle } from './PanelCard'
import { ModelTag } from './PanelModels'

interface Props {
  botId: string
  botName: string
  flows: Flow[]
  tasks: TaskView[] // its recent tasks, unfinished first: the runs of each flow
  flowId: string // the one to show first
  onFill: (text: string) => void // closes the dialog and puts the text in the bot's message box
  onClose: () => void
}

/** A bot's flows over the app: all of them on the left, the one picked with its steps and recent runs on the right. */
export function FlowDialog({ botId, botName, flows, tasks, flowId, onFill, onClose }: Props) {
  const words = strings().bot.flows
  const [shownId, setShownId] = useState(flowId)
  const [isListShown, setIsListShown] = useState(false)
  const flow = flows.find((candidate) => candidate.id === shownId) ?? flows[0]
  if (!flow) return null
  const runsOf = (id: string) => tasks.filter((task) => task.flowId === id)
  const list = (
    <ul aria-label={words.title}>
      {flows.map((each) => (
        <li key={each.id}>
          <button
            type="button"
            aria-current={each.id === flow.id}
            onClick={() => {
              setShownId(each.id)
              setIsListShown(false)
            }}
            className="flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left text-sm aria-current:bg-hover max-sm:h-11 max-sm:text-md max-sm:aria-current:bg-transparent"
          >
            <span className="text-soft">
              <Icon name="flow" size={15} />
            </span>
            <span className="min-w-0 flex-1 truncate">{each.name}</span>
            {runsOf(each.id).some(isUnfinished) ? (
              <span className="shrink-0 text-xs text-accent">{words.inUse}</span>
            ) : (
              <span className="shrink-0 text-xs text-muted">{words.steps(each.steps.length)}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
  return (
    <ListDetailDialog
      title={words.dialogTitle(botName)}
      list={list}
      listName={words.title}
      backLabel={words.back}
      isListShown={isListShown}
      onShowList={() => setIsListShown(true)}
      heading={flow.name}
      facts={words.stepsUpdated(flow.steps.length, dateTimeLabel(flow.updatedAt))}
      actions={
        <>
          <DetailAction onClick={() => onFill(words.editStarter(flow.name))}>{words.editInChat}</DetailAction>
          <DetailAction onClick={() => onFill(words.runStarter(flow.name))}>{words.useInChat}</DetailAction>
        </>
      }
      onClose={onClose}
    >
      <FlowDetail key={flow.id} botId={botId} flow={flow} runs={runsOf(flow.id)} onClose={onClose} />
    </ListDetailDialog>
  )
}

interface DetailProps {
  botId: string
  flow: Flow
  runs: TaskView[]
  onClose: () => void
}

/** When the flow is used, its steps and what to watch out for, and the tasks that followed it lately: each opens live in the panel. */
function FlowDetail({ botId, flow, runs, onClose }: DetailProps) {
  const words = strings().bot.flows
  const now = useNow(ELAPSED_REFRESH_MS)
  const { openTask } = useNavigation()
  return (
    <div className="flex max-w-[680px] flex-col px-6 pt-1 pb-8 max-sm:px-4.5">
      {flow.model && <ModelTag model={flow.model.model} />}
      <PanelSectionTitle>{words.when}</PanelSectionTitle>
      <p className="text-md text-ink">{flow.when}</p>
      <PanelSectionTitle>{words.stepsTitle}</PanelSectionTitle>
      <ol aria-label={words.stepsTitle} className="flex flex-col gap-2.5">
        {flow.steps.map((step, index) => (
          <li key={`${index}-${step}`} className="flex gap-2.5 text-md leading-normal text-ink">
            <span className="grid size-5 shrink-0 translate-y-0.5 place-items-center rounded-full bg-bubble text-xs font-semibold text-soft tabular-nums">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      {flow.notes.length > 0 && (
        <>
          <PanelSectionTitle>{words.cautions}</PanelSectionTitle>
          <PanelCard>
            <ul aria-label={words.cautions}>
              {flow.notes.map((note, index) => (
                <li key={`${index}-${note}`} className="p-3 text-md leading-normal text-ink">
                  {note}
                </li>
              ))}
            </ul>
          </PanelCard>
        </>
      )}
      <PanelSectionTitle>{words.recentRuns}</PanelSectionTitle>
      {runs.length ? (
        <PanelCard>
          <ul aria-label={words.recentRuns}>
            {runs.map((task) => (
              <li key={task.id} className="p-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    openTask({ botId, taskId: task.id })
                  }}
                  className="flex w-full items-center gap-2 rounded-md p-2 text-left leading-[1.35]"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-md text-ink">{task.title}</span>
                    <small
                      data-status={task.status}
                      className="truncate text-sm text-muted data-[status=failed]:text-danger"
                    >
                      {isUnfinished(task)
                        ? taskProgressLabel(task, now)
                        : `${strings().common.taskStatus[task.status]} · ${dateTimeLabel(task.endedAt ?? task.createdAt)}`}
                    </small>
                  </span>
                  <span className="text-muted">
                    <Icon name="chevron" size={16} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </PanelCard>
      ) : (
        <p className="text-sm text-muted">{words.noRuns}</p>
      )}
    </div>
  )
}

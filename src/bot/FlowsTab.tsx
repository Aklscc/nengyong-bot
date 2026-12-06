import { isUnfinished, type TaskView } from '../../shared/bridge'
import type { Flow } from '../../shared/flow'
import { strings } from '../../shared/strings'
import { useNavigation } from '../NavigationContext'
import { dateTimeLabel } from '../timeLabel'
import { PanelAddRow, PanelCard } from './PanelCard'
import { ModelTag } from './PanelModels'

const TEACH_TEXT = strings().bot.flows.teachStarter

interface Props {
  botId: string
  flows: Flow[]
  tasks: TaskView[] // its recent tasks, unfinished first: the runs of each flow
  onFill: (text: string) => void // puts a message in the box for the user to finish and send
}

/** The panel's 流程 tab: the flows the bot saved; each opens in a FlowDialog. */
export function FlowsTab({ botId, flows, tasks, onFill }: Props) {
  const words = strings().bot.flows
  const { openFlow } = useNavigation()
  return (
    <>
      <p className="pt-3.5 pb-2.5 text-sm text-muted">{words.intro}</p>
      {flows.length > 0 && (
        <PanelCard>
          <ul aria-label={words.title}>
            {flows.map((flow) => (
              <li key={flow.id} className="p-1">
                <FlowRow
                  flow={flow}
                  runs={tasks.filter((task) => task.flowId === flow.id)}
                  onOpen={() => openFlow(botId, flow.id)}
                />
              </li>
            ))}
          </ul>
        </PanelCard>
      )}
      <PanelAddRow title={words.teach} hint={words.teachHint} onClick={() => onFill(TEACH_TEXT)} />
    </>
  )
}

function FlowRow({ flow, runs, onOpen }: { flow: Flow; runs: TaskView[]; onOpen: () => void }) {
  const words = strings().bot.flows
  const last = runs[0]
  return (
    <button type="button" onClick={onOpen} className="flex w-full flex-col rounded-md p-2 text-left leading-[1.35]">
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-md text-ink">{flow.name}</span>
        {runs.some(isUnfinished) && <span className="shrink-0 text-xs text-accent">{words.inUse}</span>}
      </span>
      <small className="truncate text-sm text-soft">{flow.when}</small>
      <small className="mt-1 text-xs text-muted">
        {words.steps(flow.steps.length)} · {last ? words.lastUsed(dateTimeLabel(last.createdAt)) : words.notUsedLately}
      </small>
      {flow.model && <ModelTag model={flow.model.model} />}
    </button>
  )
}

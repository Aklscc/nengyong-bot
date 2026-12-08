import { type Bot, MAIN_BOT_ID } from '../../shared/bot'
import type { PanelData } from '../../shared/bridge'
import { type SkillKey, SkillDialog } from '../skills/SkillDialog'
import { DutyDialog, type DutyPage } from './DutyDialog'
import { FlowDialog } from './FlowDialog'

/** A bot's duty, a flow or a skill open over the app; a skill among the skills of the bot it is shown for. */
export type OpenedAbility =
  | { kind: 'duty'; botId: string; page: DutyPage }
  | { kind: 'flow'; botId: string; flowId: string }
  | { kind: 'skill'; scopeId: string; skill: SkillKey }

/** A skill opened from a bot's chat or panel: the main bot's dialog lists every bot's skills, any other's its own. */
export function openedSkill(viewerId: string, skill: SkillKey): OpenedAbility {
  return { kind: 'skill', scopeId: viewerId === MAIN_BOT_ID ? MAIN_BOT_ID : skill.botId, skill }
}

interface Props {
  opened: OpenedAbility
  bots: Bot[]
  panelOf: (botId: string) => PanelData
  isOkrOn: boolean
  onFill: (botId: string, text: string) => void // puts the text in the bot's message box
  onReview?: (botId: string, isOn: boolean) => void // a duty's weekly review; absent on a device
  onReveal?: (skill: SkillKey) => Promise<void> // absent where there is no Finder
  onClose: () => void
}

/** The DutyDialog, FlowDialog or SkillDialog opened, with what it lists; nothing while its bot is gone. */
export function AbilityDialog({ opened, bots, panelOf, isOkrOn, onFill, onReview, onReveal, onClose }: Props) {
  const ownerId = opened.kind === 'skill' ? opened.scopeId : opened.botId
  const bot = bots.find((candidate) => candidate.id === ownerId)
  if (!bot) return null
  const panel = panelOf(bot.id)
  const fill = (text: string) => {
    onClose()
    onFill(bot.id, text)
  }
  switch (opened.kind) {
    case 'duty':
      return (
        <DutyDialog
          bot={bot}
          bots={bots}
          duty={panel.duty}
          routines={panel.routines}
          isOkrOn={isOkrOn}
          page={opened.page}
          onFill={fill}
          onReview={onReview && ((isOn) => onReview(bot.id, isOn))}
          onClose={onClose}
        />
      )
    case 'flow':
      return (
        <FlowDialog
          botId={bot.id}
          botName={bot.name}
          flows={panel.flows}
          tasks={panel.tasks}
          flowId={opened.flowId}
          onFill={fill}
          onClose={onClose}
        />
      )
    case 'skill':
      return (
        <SkillDialog
          bot={bot}
          bots={bots}
          skills={panel.skills}
          skill={opened.skill}
          onFill={fill}
          onReveal={onReveal}
          onClose={onClose}
        />
      )
    default:
      return opened satisfies never
  }
}

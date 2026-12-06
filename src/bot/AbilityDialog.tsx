import { type Bot, MAIN_BOT_ID } from '../../shared/bot'
import type { PanelData } from '../../shared/bridge'
import { type SkillKey, SkillDialog } from '../skills/SkillDialog'
import { FlowDialog } from './FlowDialog'

/** A flow or a skill open over the app; a skill among the skills of the bot it is shown for. */
export type OpenedAbility =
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
  onFill: (botId: string, text: string) => void // puts the text in the bot's message box
  onReveal?: (skill: SkillKey) => Promise<void> // absent where there is no Finder
  onClose: () => void
}

/** The FlowDialog or SkillDialog opened, with what it lists; nothing while its bot is gone. */
export function AbilityDialog({ opened, bots, panelOf, onFill, onReveal, onClose }: Props) {
  const ownerId = opened.kind === 'flow' ? opened.botId : opened.scopeId
  const bot = bots.find((candidate) => candidate.id === ownerId)
  if (!bot) return null
  const panel = panelOf(bot.id)
  const fill = (text: string) => {
    onClose()
    onFill(bot.id, text)
  }
  return opened.kind === 'flow' ? (
    <FlowDialog
      botId={bot.id}
      botName={bot.name}
      flows={panel.flows}
      tasks={panel.tasks}
      flowId={opened.flowId}
      onFill={fill}
      onClose={onClose}
    />
  ) : (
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
}

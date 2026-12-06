import { AnimatePresence } from 'motion/react'
import { Suspense, use, useState } from 'react'
import { SKILL_FILE, type SkillView, splitFrontmatter } from '../../shared/skill'
import { strings } from '../../shared/strings'
import { PanelCard, PanelSectionTitle } from '../bot/PanelCard'
import { ipcErrorMessage, type Loaded, settle } from '../ipcErrorMessage'
import { dateTimeLabel } from '../timeLabel'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { DocumentMarkdown } from '../ui/DocumentMarkdown'
import { Icon } from '../ui/Icon'
import { useSkills } from './SkillsContext'

interface Props {
  skill: SkillView
  botName: string // whose it is
  isOthers: boolean // the main bot's list showing another bot's skill
  onRemove?: () => Promise<void> // absent where skills are not removed (a device)
}

/** What a skill is for: when the bot uses it, how (its SKILL.md), the scripts it runs, and its uses. */
export function SkillAbout({ skill, botName, isOthers, onRemove }: Props) {
  const words = strings().skills.detail
  const { reader } = useSkills()
  // read once per skill shown: its key changes with a reinstall, so a new version mounts a new one
  const [instructions] = useState(() =>
    settle(reader.skillFile({ kind: 'installed', botId: skill.botId, name: skill.name }, SKILL_FILE)),
  )
  const [isConfirming, setIsConfirming] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const remove = () => onRemove?.().catch((error) => setFailure(words.removeFailed(ipcErrorMessage(error))))
  return (
    <div className="flex max-w-[680px] flex-col px-6 pt-1 pb-8 max-sm:px-4.5">
      {isOthers && (
        <p className="mt-3 w-fit rounded-full bg-bubble px-2.5 py-0.5 text-sm text-soft">{words.owner(botName)}</p>
      )}
      <PanelSectionTitle>{words.when}</PanelSectionTitle>
      <p className="text-md leading-normal text-ink">{skill.description}</p>
      <PanelSectionTitle>{words.how}</PanelSectionTitle>
      <PanelCard className="px-4 py-3.5">
        <Suspense fallback={<p className="text-sm text-muted">{strings().skills.files.loading}</p>}>
          <Instructions loading={instructions} />
        </Suspense>
      </PanelCard>
      {skill.scripts.length > 0 && (
        <>
          <PanelSectionTitle>{words.scripts}</PanelSectionTitle>
          <PanelCard>
            <ul aria-label={words.scripts}>
              {skill.scripts.map((script) => (
                <li key={script} className="flex items-center gap-2 px-3 py-2.5 font-mono text-xs text-soft">
                  <Icon name="terminal" size={14} />
                  <span className="truncate">{script}</span>
                </li>
              ))}
            </ul>
          </PanelCard>
          <p className="mt-2 px-0.5 text-xs text-muted">{words.scriptsNote}</p>
        </>
      )}
      <PanelSectionTitle>{words.usage}</PanelSectionTitle>
      <p className="text-md text-ink">
        {skill.lastUsedAt === null ? words.notUsed : words.uses(skill.uses, dateTimeLabel(skill.lastUsedAt))}
      </p>
      {failure && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {failure}
        </p>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={() => setIsConfirming(true)}
          className="mt-6 -ml-1 self-start rounded-md px-1 py-0.5 text-sm text-danger"
        >
          {words.remove}
        </button>
      )}
      <AnimatePresence>
        {isConfirming && (
          <ConfirmDialog
            title={words.removeTitle(skill.name)}
            body={words.removeBody(botName)}
            confirmLabel={words.remove}
            onConfirm={() => void remove()}
            onClose={() => setIsConfirming(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function Instructions({ loading }: { loading: Promise<Loaded<string | null>> }) {
  const loaded = use(loading)
  if (loaded.kind === 'failed')
    return <p className="text-sm text-danger">{strings().skills.files.failed(loaded.message)}</p>
  // the front matter repeats the name and description shown above it
  return <DocumentMarkdown text={splitFrontmatter(loaded.value ?? '').body} />
}

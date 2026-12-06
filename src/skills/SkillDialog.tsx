import { useState } from 'react'
import { type Bot, MAIN_BOT_ID } from '../../shared/bot'
import type { SkillView } from '../../shared/skill'
import { strings } from '../../shared/strings'
import { BotAvatar } from '../bot/BotAvatar'
import { ipcErrorMessage } from '../ipcErrorMessage'
import { dateLabel } from '../timeLabel'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'
import { DetailAction, ListDetailDialog } from '../ui/ListDetailDialog'
import { Segmented } from '../ui/Segmented'
import { useFlash } from '../ui/useFlash'
import { collectionOf } from './collectionOf'
import { SkillAbout } from './SkillAbout'
import { SkillFiles } from './SkillFiles'
import { useSkills } from './SkillsContext'
import { sourceLabel } from './sourceLabel'

/** A skill of one bot, as a SkillDialog opens it. */
export interface SkillKey {
  botId: string
  name: string
}

interface Props {
  bot: Bot // whose skills these are; the main bot's are every bot's
  bots: Bot[]
  skills: SkillView[] // what it can use
  skill: SkillKey // the one to show first
  onFill: (text: string) => void // closes the dialog and puts the text in the bot's message box
  onReveal?: (skill: SkillKey) => Promise<void> // shows its folder in Finder; absent where there is no Finder
  onClose: () => void
}

type View = 'about' | 'files'

/** A bot's skills over the app: all of them on the left by collection, the one picked on the right, what it is for or its files. */
export function SkillDialog({ bot, bots, skills, skill, onFill, onReveal, onClose }: Props) {
  const words = strings().skills
  const { reader, manager } = useSkills()
  const [shownKey, setShownKey] = useState(skill)
  const [view, setView] = useState<View>('about')
  const [isListShown, setIsListShown] = useState(false)
  const [revealFailure, flashRevealFailure] = useFlash<string>()
  const isMain = bot.id === MAIN_BOT_ID
  const shown =
    skills.find((candidate) => candidate.botId === shownKey.botId && candidate.name === shownKey.name) ?? skills[0]
  if (!shown) return null
  const botName = (id: string) => bots.find((candidate) => candidate.id === id)?.name ?? id
  const key = { botId: shown.botId, name: shown.name }
  const pick = (next: SkillKey) => {
    setShownKey(next)
    setIsListShown(false)
  }
  const remove =
    manager &&
    (async () => {
      await manager.removeSkills(shown.botId, [shown.name])
      if (skills.length === 1) onClose()
    })
  const views = [
    { id: 'about', label: words.detail.about },
    { id: 'files', label: `${words.files.list} ${shown.fileCount}` },
  ] as const
  return (
    <ListDetailDialog
      title={isMain ? words.list.teamDialogTitle : words.list.dialogTitle(bot.name)}
      list={<SkillList skills={skills} bots={bots} isMain={isMain} shown={key} onPick={pick} />}
      listName={words.list.title}
      backLabel={words.detail.back}
      isListShown={isListShown}
      onShowList={() => setIsListShown(true)}
      heading={shown.name}
      facts={[
        shown.version && words.detail.version(shown.version),
        sourceLabel(shown.source),
        words.detail.installedOn(dateLabel(shown.installedAt)),
      ]
        .filter(Boolean)
        .join(' · ')}
      tools={
        <span className="flex shrink-0 items-center gap-1">
          <Segmented label={words.detail.views} options={views} value={view} onChange={setView} />
          {revealFailure && (
            <span role="alert" className="max-w-[200px] truncate text-sm text-danger">
              {revealFailure}
            </span>
          )}
          {onReveal && (
            <IconButton
              icon="folder"
              label={words.files.reveal}
              onClick={() =>
                onReveal(key).catch((error) => flashRevealFailure(words.files.failed(ipcErrorMessage(error))))
              }
            />
          )}
        </span>
      }
      actions={
        <DetailAction onClick={() => onFill(words.detail.useStarter(shown.name))}>{words.detail.use}</DetailAction>
      }
      onClose={onClose}
    >
      {view === 'about' ? (
        <SkillAbout
          key={`${shown.botId}/${shown.name}/${shown.installedAt}`}
          skill={shown}
          botName={botName(shown.botId)}
          isOthers={shown.botId !== bot.id}
          onRemove={remove}
        />
      ) : (
        <SkillFiles
          key={`${shown.botId}/${shown.name}/${shown.installedAt}`}
          skill={{ kind: 'installed', ...key }}
          reader={reader}
        />
      )}
    </ListDetailDialog>
  )
}

interface ListProps {
  skills: SkillView[]
  bots: Bot[] // the main bot's list is grouped by them
  isMain: boolean
  shown: SkillKey
  onPick: (skill: SkillKey) => void
}

/** The skills under the collection each came from, as the panel groups them; the main bot's under each bot first. */
function SkillList({ skills, bots, isMain, shown, onPick }: ListProps) {
  const owners = [...Map.groupBy(skills, (skill) => skill.botId)]
  return (
    <ul aria-label={strings().skills.list.title}>
      {owners.map(([owner, ofOwner]) => {
        const ownerBot = bots.find((candidate) => candidate.id === owner)
        return (
          <li key={owner}>
            {isMain && (
              <span className="flex h-8 items-center gap-2 px-2 text-sm text-soft">
                {ownerBot && <BotAvatar bot={ownerBot} size={18} />}
                <span className="truncate">{ownerBot?.name ?? owner}</span>
              </span>
            )}
            <ul>
              {[...Map.groupBy(ofOwner, (skill) => collectionOf(skill.source).id)].map(([id, members]) => (
                <li key={id}>
                  <span className="flex h-7 items-center gap-1.5 px-2 text-xs text-muted">
                    <Icon name="folder" size={14} />
                    <span className="truncate">{collectionOf(members[0].source).name}</span>
                  </span>
                  <ul>
                    {members.map((skill) => (
                      <li key={skill.name}>
                        <button
                          type="button"
                          aria-current={skill.botId === shown.botId && skill.name === shown.name}
                          onClick={() => onPick({ botId: skill.botId, name: skill.name })}
                          className="flex h-8 w-full items-center gap-2 rounded-sm pr-2 pl-6 text-left text-sm aria-current:bg-hover max-sm:h-11 max-sm:text-md max-sm:aria-current:bg-transparent"
                        >
                          <span className="text-soft">
                            <Icon name="skill" size={15} />
                          </span>
                          <span className="min-w-0 flex-1 truncate">{skill.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}

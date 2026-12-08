import type { Bot } from '../../shared/bot'
import type { Boundary, Duty } from '../../shared/duty'
import { strings } from '../../shared/strings'
import { BotAvatar } from './BotAvatar'
import { PanelCard, PanelSectionTitle } from './PanelCard'

/** The duty page: why the bot is there, in the largest words; each thing it does, when and how; and whose the rest is. */
export function DutyDetail({ duty, bots }: { duty: Duty; bots: Bot[] }) {
  const words = strings().bot.duty
  return (
    <div className="flex max-w-[680px] flex-col px-6 pt-4 pb-8 max-sm:px-4.5">
      <small className="text-xs text-muted">{words.purpose}</small>
      <p className="mt-1.5 text-xl leading-snug font-semibold text-balance break-keep wrap-anywhere text-ink">
        {duty.purpose}
      </p>
      {duty.responsibilities.length > 0 && (
        <>
          <PanelSectionTitle>{words.responsibilities}</PanelSectionTitle>
          <PanelCard>
            <ul
              aria-label={words.responsibilities}
              className="grid grid-cols-[fit-content(40%)_minmax(0,1fr)] gap-x-3 divide-y divide-line"
            >
              {duty.responsibilities.map(({ when, what, how }) => (
                <li key={`${when}-${what}`} className="col-span-2 grid grid-cols-subgrid items-baseline px-3.5 py-3">
                  <span className="text-sm text-muted">{when}</span>
                  <span className="flex flex-col gap-0.5 text-md leading-normal text-ink">
                    {what}
                    <small className="text-sm text-soft">{how}</small>
                  </span>
                </li>
              ))}
            </ul>
          </PanelCard>
        </>
      )}
      {duty.outOfScope.length > 0 && (
        <>
          <PanelSectionTitle>{words.outOfScope}</PanelSectionTitle>
          <PanelCard>
            <ul aria-label={words.outOfScope} className="divide-y divide-line">
              {duty.outOfScope.map((boundary) => (
                <li key={boundary.what} className="flex items-center gap-3 px-3.5 py-2.5 text-md text-soft">
                  <span className="min-w-0 flex-1">{boundary.what}</span>
                  <Owner boundary={boundary} bots={bots} />
                </li>
              ))}
            </ul>
          </PanelCard>
        </>
      )}
    </div>
  )
}

/** Whose a boundary is: another bot, with its face and its name as it is now, or whoever the bot wrote. */
function Owner({ boundary, bots }: { boundary: Boundary; bots: Bot[] }) {
  const words = strings().bot.duty
  const bot = bots.find((candidate) => candidate.id === boundary.botId)
  if (!bot && !boundary.owner) return null
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted">
      <span>{words.ownedBy}</span>
      {bot && <BotAvatar bot={bot} size={18} />}
      <span>{bot?.name ?? boundary.owner}</span>
    </span>
  )
}

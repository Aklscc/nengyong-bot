import { animate, useReducedMotion } from 'motion/react'
import { use } from 'react'
import { type Bot, MAIN_BOT_ID } from '../../shared/bot'
import { locale } from '../../shared/language'
import {
  isUnlocked,
  levelOf,
  OUTFIT_SLOTS,
  OUTFITS,
  OutfitId,
  type OutfitSlot,
  takeOff,
  toggleOutfit,
  wornOn,
} from '../../shared/outfit'
import { strings } from '../../shared/strings'
import { tierOf } from '../../shared/trust'
import { useFlash } from '../ui/useFlash'
import { BotAvatar } from './BotAvatar'
import { GraduatedContext } from './GraduatedContext'

const SHAKE = { x: [0, -3, 3, -2, 1, 0] }
const SHAKE_S = 0.35

interface Props {
  bot: Bot
  level: number
  onPick: (outfit: OutfitId[]) => void
}

/** The avatar editor's outfit page: one piece per slot, applied the moment it is picked. A piece the bot's trust has not
 * unlocked yet stays grey; pressing it says how many levels are left instead. One already worn always comes off. */
export function OutfitPicker({ bot, level, onPick }: Props) {
  const words = strings().bot.outfit
  const outfit = bot.outfit ?? []
  const isMainBot = bot.id === MAIN_BOT_ID
  const isGraduated = use(GraduatedContext)
  const [refused, refuse] = useFlash<OutfitId>()
  const isReducedMotion = useReducedMotion()
  const shownLevel = refused ? levelOf(refused) : nextOutfitLevelOf(level, isMainBot)

  return (
    <div className="flex flex-col gap-2">
      {bot.avatar && <p className="rounded-md bg-bubble px-2.5 py-1.5 text-xs text-soft">{words.onPicture}</p>}
      {OUTFIT_SLOTS.map((slot) => (
        <section key={slot}>
          <div className="flex h-5 items-center justify-between text-xs text-muted">
            {words.slots[slot]}
            {wornOn(outfit, slot) && (
              <button
                type="button"
                aria-label={words.takeOffFrom(words.slots[slot])}
                onClick={() => onPick(takeOff(outfit, slot))}
                className="rounded-sm px-1.5 text-soft"
              >
                {words.takeOff}
              </button>
            )}
          </div>
          <div role="group" aria-label={words.slots[slot]} className="grid grid-cols-6 justify-items-center">
            {piecesOn(slot).map((id) => {
              const isLocked = !outfit.includes(id) && !isUnlocked(id, level, isMainBot, isGraduated)
              const from = levelOf(id)
              const label = !isLocked
                ? words.items[id]
                : from === undefined
                  ? words.fromGuide(words.items[id])
                  : words.unlocksAt(words.items[id], from)
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={outfit.includes(id)}
                  aria-label={label}
                  title={label}
                  data-locked={isLocked || undefined}
                  onClick={(event) => {
                    if (!isLocked) return onPick(toggleOutfit(outfit, id))
                    refuse(id)
                    if (!isReducedMotion) animate(event.currentTarget, SHAKE, { duration: SHAKE_S })
                  }}
                  className="group/piece relative grid place-items-center rounded-xl p-1 aria-pressed:ring-2 aria-pressed:ring-ink/20"
                >
                  <span className="flex group-data-locked/piece:opacity-40 group-data-locked/piece:grayscale">
                    <BotAvatar bot={{ ...bot, avatar: undefined, outfit: [id] }} size={36} animated={false} />
                  </span>
                  {isLocked && (
                    <span
                      style={from === undefined ? undefined : { backgroundColor: tierOf(from).color }}
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-ink px-1 text-xs leading-4 font-semibold whitespace-nowrap text-white tabular-nums ring-2 ring-surface"
                    >
                      {from === undefined ? words.guideBadge : `Lv.${from}`}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>
      ))}
      <p
        role="status"
        data-refused={refused !== undefined || undefined}
        className="flex min-h-[30px] items-center gap-1.5 rounded-md bg-side px-2.5 py-1 text-xs text-soft data-refused:text-ink"
      >
        {shownLevel !== undefined && (
          <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: tierOf(shownLevel).color }} />
        )}
        {refused ? refusalLine(refused, level) : nextLine(level, isMainBot)}
      </p>
    </div>
  )
}

const piecesOn = (slot: OutfitSlot) => OutfitId.options.filter((id) => OUTFITS[id].slot === slot)

function nextOutfitLevelOf(level: number, isMainBot: boolean) {
  const levels = OutfitId.options.flatMap((id) => {
    const from = levelOf(id)
    return from === undefined || isUnlocked(id, level, isMainBot, false) ? [] : [from]
  })
  return levels.length ? Math.min(...levels) : undefined
}

function nextLine(level: number, isMainBot: boolean) {
  const words = strings().bot.outfit
  const from = nextOutfitLevelOf(level, isMainBot)
  if (from === undefined) return words.allUnlocked
  const names = OutfitId.options
    .filter((id) => levelOf(id) === from && !isUnlocked(id, level, isMainBot, false))
    .map((id) => words.items[id])
  return words.next(from - level, tierOf(from).name, new Intl.ListFormat(locale()).format(names))
}

function refusalLine(id: OutfitId, level: number) {
  const words = strings().bot.outfit
  const from = levelOf(id)
  if (from === undefined) return words.fromGuide(words.items[id])
  return words.needs(words.items[id], from, tierOf(from).name, from - level)
}

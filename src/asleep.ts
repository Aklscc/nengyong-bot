import { botCreatedAt, MAIN_BOT_ID } from '../shared/bot'
import { isUnfinished } from '../shared/bridge'
import { strings } from '../shared/strings'
import type { Thread } from './harnessState'

const DAY_MS = 86_400_000
export const ASLEEP_AFTER_MS = 3 * DAY_MS

/** A bot whose chat has had nothing new for ASLEEP_AFTER_MS. since: its last entry, or when it was made if it never had one. */
export interface Asleep {
  since: number
  hasTalked: boolean
}

/**
 * Only a new entry wakes it, so opening its chat does not. The main bot never sleeps, nor does a bot with a routine
 * switched on, nor one replying, at work or waiting on the user.
 */
export function asleepOf(botId: string, thread: Thread, now: number): Asleep | null {
  if (botId === MAIN_BOT_ID || thread.lastAt === undefined) return null
  if (thread.progress || thread.decisions || thread.panel.tasks.some(isUnfinished)) return null
  if (thread.panel.routines.some((routine) => routine.isEnabled)) return null
  const since = thread.lastAt ?? botCreatedAt(botId)
  if (since === undefined || now - since < ASLEEP_AFTER_MS) return null
  return { since, hasTalked: thread.lastAt !== null }
}

export function asleepLabel({ since, hasTalked }: Asleep, now: number): string {
  const days = Math.floor((now - since) / DAY_MS)
  return hasTalked ? strings().sidebar.status.quiet(days) : strings().sidebar.status.unused(days)
}

import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import type { HarnessEvent } from '../shared/bridge'
import { patchRoutine } from './routines'
import type { Store } from './store'

const FILE_NAME = 'okr.json'

const ReviewRef = z.object({ botId: z.string(), routineId: z.string() })
type ReviewRef = z.infer<typeof ReviewRef>

const OkrFile = z.object({
  isOn: z.boolean(),
  pausedReviews: z.array(ReviewRef).default([]), // the weekly reviews turning it off paused, resumed when it is back on
})
type OkrFile = z.infer<typeof OkrFile>

/**
 * OKR mode: one switch for every bot, saved in `dir`. Off, bots get no OKR tools or prompt and their weekly reviews pause;
 * the OKRs and their progress stay. Before the switch, every agreed duty was objectives: a home with some starts it on.
 */
export function createOkrMode(dir: string, store: Store, emit: (event: HarnessEvent) => void) {
  const file = path.join(dir, FILE_NAME)
  let current: OkrFile = load(file) ?? {
    isOn: Object.values(store.get().bots).some((bot) => bot.duty.okr),
    pausedReviews: [],
  }

  return {
    isOn: () => current.isOn,
    set(isOn: boolean) {
      if (isOn === current.isOn) return
      const switched = isOn ? current.pausedReviews : enabledReviews(store)
      const next = { isOn, pausedReviews: isOn ? [] : switched }
      fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`)
      current = next
      for (const review of switched) switchReview(store, emit, review, isOn)
      emit({ kind: 'okr-mode', isOn })
    },
  }
}

function enabledReviews(store: Store): ReviewRef[] {
  return Object.values(store.get().bots).flatMap(({ id, duty, routines }) => {
    const review = routines.find((routine) => routine.id === duty.reviewRoutineId)
    return review?.isEnabled ? [{ botId: id, routineId: review.id }] : []
  })
}

// a review deleted, or its bot, while OKR mode was off is gone: nothing to resume
function switchReview(store: Store, emit: (event: HarnessEvent) => void, review: ReviewRef, isOn: boolean) {
  const bot = store.get().bots[review.botId]
  if (bot?.routines.some((each) => each.id === review.routineId))
    patchRoutine(store, emit, review.botId, review.routineId, { isEnabled: isOn })
}

function load(file: string): OkrFile | null {
  try {
    if (!fs.existsSync(file)) return null
    return OkrFile.parse(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch {
    return null // only the settings page writes this file: a hand-broken one starts over as if never switched
  }
}

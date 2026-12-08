import { describe, expect, it } from 'vitest'
import type { RoutineView, TaskView } from '../shared/bridge'
import { MAIN_BOT_ID } from '../shared/bot'
import { ASLEEP_AFTER_MS, asleepLabel, asleepOf } from './asleep'
import { EMPTY_THREAD, type Thread } from './harnessState'

const NOW = new Date('2026-12-05T10:00:00+08:00').getTime()
const DAY = 86_400_000
const MINUTE = 60_000

const quietFor = (ms: number): Thread => ({ ...EMPTY_THREAD, lastAt: NOW - ms })
const madeAgo = (ms: number) => `b${(NOW - ms).toString(36)}ab12`
const routine = (isEnabled: boolean): RoutineView => ({
  id: 'r1',
  name: '日报',
  timezone: 'Asia/Shanghai',
  isEnabled,
  nextRunAt: isEnabled ? NOW + DAY : null,
})

describe('asleepOf', () => {
  it('puts a bot to sleep once its chat has had nothing new for three days', () => {
    expect(asleepOf('b1', quietFor(ASLEEP_AFTER_MS), NOW)).toEqual({ since: NOW - ASLEEP_AFTER_MS, hasTalked: true })
  })

  it('keeps a bot awake a minute short of three days', () => {
    expect(asleepOf('b1', quietFor(ASLEEP_AFTER_MS - MINUTE), NOW)).toBeNull()
  })

  it('counts from when the bot was made if its chat never had an entry', () => {
    const id = madeAgo(5 * DAY)
    expect(asleepOf(id, { ...EMPTY_THREAD, lastAt: null }, NOW)).toEqual({ since: NOW - 5 * DAY, hasTalked: false })
  })

  it('keeps awake a built-in bot that never had an entry, since nothing says when it was made', () => {
    expect(asleepOf('secretary', { ...EMPTY_THREAD, lastAt: null }, NOW)).toBeNull()
  })

  it('says nothing about a bot whose chat has not been read yet', () => {
    expect(asleepOf(madeAgo(5 * DAY), EMPTY_THREAD, NOW)).toBeNull()
  })

  it('never puts the main bot to sleep', () => {
    expect(asleepOf(MAIN_BOT_ID, quietFor(30 * DAY), NOW)).toBeNull()
  })

  it('keeps awake a bot that replies, works or waits on the user, however quiet its chat', () => {
    const quiet = quietFor(30 * DAY)
    const running: TaskView = {
      id: 't1',
      title: '巡检',
      status: 'running',
      statusText: '',
      createdAt: NOW - MINUTE,
      endedAt: null,
      requestedBy: null,
      isRoutine: false,
    }
    const replying = { ...quiet, progress: { runId: 'r1', activity: null, since: NOW, draw: 0 } }
    const working = { ...quiet, panel: { ...EMPTY_THREAD.panel, tasks: [running] } }
    const deciding = { ...quiet, decisions: 1 }
    expect([replying, working, deciding].map((thread) => asleepOf('b1', thread, NOW))).toEqual([null, null, null])
  })

  it('keeps awake a bot with a routine switched on', () => {
    const thread = { ...quietFor(30 * DAY), panel: { ...EMPTY_THREAD.panel, routines: [routine(true)] } }
    expect(asleepOf('b1', thread, NOW)).toBeNull()
  })

  it('lets a bot whose routines are all paused fall asleep', () => {
    const thread = { ...quietFor(30 * DAY), panel: { ...EMPTY_THREAD.panel, routines: [routine(false)] } }
    expect(asleepOf('b1', thread, NOW)).not.toBeNull()
  })
})

describe('asleepLabel', () => {
  it('says how many whole days its chat has been quiet', () => {
    expect(asleepLabel({ since: NOW - 5 * DAY - 3 * 3_600_000, hasTalked: true }, NOW)).toBe('5 天没动静')
  })

  it('says how long ago a bot nobody has talked to was made', () => {
    expect(asleepLabel({ since: NOW - 8 * DAY, hasTalked: false }, NOW)).toBe('建好 8 天，还没用过')
  })
})

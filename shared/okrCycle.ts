import { z } from 'zod'
import { locale } from './language'
import { calendarDate, calendarDay } from './timezone'

/** The days an OKR runs, both included, on the app timezone's calendar: a quarter by default, or a month, or any span. */
export const Cycle = z.object({ start: z.iso.date(), end: z.iso.date() })
export type Cycle = z.infer<typeof Cycle>

export const MIN_CYCLE_DAYS = 14
export const MAX_CYCLE_DAYS = 184

const DAY_MS = 86_400_000

/** 2026 Q4, 2026年12月, or 11/18–1/10: what a cycle is called, read from its days. */
export function cycleLabel({ start, end }: Cycle): string {
  const [year, month] = start.split('-').map(Number)
  const isMonthStart = start.endsWith('-01')
  if (isMonthStart && end === lastDay(year, month + 2) && month % 3 === 1) return `${year} Q${(month + 2) / 3}`
  if (isMonthStart && end === lastDay(year, month)) return monthName(start)
  return cycleRange({ start, end })
}

/** 10/1–12/31: a cycle's first and last days. */
export const cycleRange = ({ start, end }: Cycle) => `${dayName(start)}–${dayName(end)}`

/** The quarter `at` falls in. */
export function quarterOf(at: number): Cycle {
  const [year, month] = calendarDate(at).split('-').map(Number)
  const first = month - ((month - 1) % 3)
  return { start: `${year}-${String(first).padStart(2, '0')}-01`, end: lastDay(year, first + 2) }
}

export const cycleDays = ({ start, end }: Cycle) => dayOf(end) - dayOf(start) + 1

/** Days from `at`'s, included, to the last; 0 once it has ended. */
export const daysLeft = (cycle: Cycle, at: number) =>
  Math.max(0, Math.min(cycleDays(cycle), dayOf(cycle.end) - calendarDay(at) + 1))

/** How much of the cycle has gone by at `at`: 0 before it starts, 1 once it has ended. */
export const cycleProgress = (cycle: Cycle, at: number) => 1 - daysLeft(cycle, at) / cycleDays(cycle)

const dayOf = (date: string) => Date.parse(date) / DAY_MS

// month is 1–12 and may run past 12; day 0 of the next month is the last of this one
const lastDay = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)

const monthName = (date: string) =>
  new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.parse(date))

const dayName = (date: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(date))

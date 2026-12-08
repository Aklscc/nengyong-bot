import { describe, expect, it } from 'vitest'
import { cycleDays, cycleLabel, cycleProgress, daysLeft, quarterOf } from './okrCycle'

// 2026-12-07 10:00 in Beijing
const DEC_7 = Date.parse('2026-12-07T02:00:00Z')

describe('quarterOf', () => {
  it('spans the quarter the day falls in, on the app timezone calendar', () => {
    expect(quarterOf(DEC_7)).toEqual({ start: '2026-10-01', end: '2026-12-31' })
    // 2026-03-31 20:00 UTC is already April 1st in Beijing
    expect(quarterOf(Date.parse('2026-03-31T20:00:00Z'))).toEqual({ start: '2026-04-01', end: '2026-06-30' })
  })
})

describe('cycleLabel', () => {
  it('names a whole quarter by year and quarter', () => {
    expect(cycleLabel({ start: '2026-10-01', end: '2026-12-31' })).toBe('2026 Q4')
  })

  it('names a whole month by year and month', () => {
    expect(cycleLabel({ start: '2026-12-01', end: '2026-12-31' })).toBe('2026年12月')
  })

  it('names any other span by its first and last day', () => {
    expect(cycleLabel({ start: '2026-11-18', end: '2027-01-10' })).toBe('11/18–1/10')
  })
})

describe('days', () => {
  const quarter = { start: '2026-10-01', end: '2026-12-31' }

  it('counts the days of a cycle, both ends included', () => {
    expect(cycleDays(quarter)).toBe(92)
  })

  it('counts the days left, today included, and none once it has ended', () => {
    expect(daysLeft(quarter, DEC_7)).toBe(25)
    expect(daysLeft(quarter, Date.parse('2027-01-02T02:00:00Z'))).toBe(0)
  })

  it('tells how much of the cycle has gone by, from 0 to 1', () => {
    expect(cycleProgress(quarter, Date.parse('2026-09-20T02:00:00Z'))).toBe(0)
    expect(cycleProgress(quarter, DEC_7)).toBeCloseTo(67 / 92)
    expect(cycleProgress(quarter, Date.parse('2027-02-01T02:00:00Z'))).toBe(1)
  })
})

// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { afterRun, type BackupSettings, dueIds, toNotice } from './backupSettings'

vi.mock('electron', () => ({ safeStorage: { isEncryptionAvailable: () => false } }))

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const NOW = Date.parse('2026-12-01T15:00:00+08:00')
const NAS = {
  id: 'backup-nas',
  provider: 'synology' as const,
  connection: { kind: 'webdav' as const, url: 'http://192.168.1.10:5005', username: 'me', folder: '' },
  isPaused: false,
}
const settings = (statuses: BackupSettings['statuses'], targets = [NAS]): BackupSettings => ({
  computerId: 'pc-one',
  localDir: null,
  targets,
  keyFile: null,
  statuses,
})
const done = (at: number) => ({ lastAt: at, failure: null, noticedAt: null })

it('is due once a day in every place, paused ones left out', () => {
  expect(dueIds(settings({}), NOW)).toEqual(['local', 'backup-nas'])
  expect(dueIds(settings({ local: done(NOW - HOUR_MS) }), NOW)).toEqual(['backup-nas'])
  expect(dueIds(settings({}, [{ ...NAS, isPaused: true }]), NOW)).toEqual(['local'])
})

it('counts the day on the app clock, so a backup at 23:00 the day before is not today', () => {
  const lateYesterday = Date.parse('2026-11-30T23:00:00+08:00')
  expect(dueIds(settings({ local: done(lateYesterday), 'backup-nas': done(NOW) }), NOW)).toEqual(['local'])
})

it('tries a failing place again only after an hour', () => {
  const failing = afterRun(done(NOW - DAY_MS), NOW - 10 * 60_000, '连不上')
  expect(dueIds(settings({ local: done(NOW), 'backup-nas': failing }), NOW)).toEqual([])
  expect(dueIds(settings({ local: done(NOW), 'backup-nas': failing }), NOW + HOUR_MS)).toEqual(['backup-nas'])
})

it('keeps when a place started failing across tries, and forgets it once a backup goes through', () => {
  const first = afterRun(done(NOW - DAY_MS), NOW - 2 * DAY_MS, '连不上')
  const again = afterRun(first, NOW, '还是连不上')
  expect(again.failure).toEqual({ since: NOW - 2 * DAY_MS, at: NOW, message: '还是连不上' })
  expect(afterRun(again, NOW + HOUR_MS, null)).toEqual(done(NOW + HOUR_MS))
})

it('tells about a place failing for three days once, not on every try after', () => {
  const failing = { lastAt: null, failure: { since: NOW - 3 * DAY_MS, at: NOW, message: '连不上' }, noticedAt: null }
  expect(toNotice(settings({ 'backup-nas': failing }), NOW)).toEqual(['backup-nas'])
  expect(toNotice(settings({ 'backup-nas': { ...failing, noticedAt: NOW } }), NOW + HOUR_MS)).toEqual([])
  expect(
    toNotice(settings({ 'backup-nas': { ...failing, failure: { ...failing.failure, since: NOW - DAY_MS } } }), NOW),
  ).toEqual([])
})

import { BACKUP_PROVIDERS, type BackupStatus, type BackupTargetView } from '../../shared/backup'
import { locale } from '../../shared/language'
import { strings } from '../../shared/strings'
import { timeLabel } from '../timeLabel'

const BYTES_PER_MB = 1_000_000

/** The account of a WebDAV place, the bucket and city of an object storage one. */
export function targetLabel({ provider, connection }: Pick<BackupTargetView, 'provider' | 'connection'>): string {
  if (connection.kind === 'webdav') return connection.username
  const known = BACKUP_PROVIDERS[provider]
  const city = known.kind === 'object-storage' ? (strings().backup.regions[connection.region] ?? connection.region) : ''
  return `${connection.bucket} · ${city}`
}

/** Why a place has not backed up, since when. */
export const failureLabel = (failure: NonNullable<BackupStatus['failure']>) =>
  strings().backup.page.failure(timeLabel(failure.since), failure.message)

export const sizeLabel = (bytes: number) =>
  `${(bytes / BYTES_PER_MB).toLocaleString(locale(), { maximumFractionDigits: 1 })} MB`

import { BACKUP_PROVIDERS, BackupProviderId } from '../../shared/backup'
import { strings } from '../../shared/strings'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'
import { BackupLogo } from './BackupLogo'

const GROUPS = ['webdav', 'object-storage'] as const

/** The first step of adding a cloud place: every provider, cloud drives and NAS first, then object storage. */
export function BackupProviderList({
  onPick,
  onClose,
}: {
  onPick: (provider: BackupProviderId) => void
  onClose: () => void
}) {
  const words = strings().backup.form
  return (
    <div className="flex max-h-[min(600px,80vh)] flex-col">
      <header className="flex items-center gap-2.5 pt-4 pr-3 pl-5">
        <h2 id="backup-target-title" className="flex-1 text-lg font-semibold">
          {words.title}
        </h2>
        <IconButton icon="close" label={words.close} onClick={onClose} />
      </header>
      <p className="px-5 pt-1 text-sm text-muted">{words.intro}</p>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-2 pb-3">
        {GROUPS.map((group) => (
          <section key={group}>
            <h3 className="px-2 pt-2.5 pb-1 text-xs text-muted">
              {group === 'webdav' ? words.webdav : words.objectStorage}
            </h3>
            <ul>
              {BackupProviderId.options
                .filter((provider) => BACKUP_PROVIDERS[provider].kind === group)
                .map((provider) => (
                  <li key={provider}>
                    <button
                      type="button"
                      onClick={() => onPick(provider)}
                      className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left"
                    >
                      <BackupLogo provider={provider} size={28} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-md">{strings().backup.providers[provider].name}</span>
                        <span className="block truncate text-xs text-muted">
                          {strings().backup.providers[provider].hint}
                        </span>
                      </span>
                      <span className="text-muted">
                        <Icon name="chevron" size={16} />
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

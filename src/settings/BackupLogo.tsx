import type { BackupProviderId } from '../../shared/backup'
import { strings } from '../../shared/strings'
import { Icon } from '../ui/Icon'

// each maker's own colour behind the first character of its name; a generic WebDAV server has none
const COLORS: Record<BackupProviderId, string | null> = {
  jianguoyun: '#2d8cf0',
  synology: '#3b4a5a',
  qnap: '#0071bc',
  ugreen: '#11a96b',
  zspace: '#1d2129',
  fnos: '#2f6bff',
  webdav: null,
  aliyun: '#ff6a00',
  tencent: '#006eff',
  volcengine: '#1664ff',
}

/** The round mark of a place backups go: this computer, or a cloud provider. */
export function BackupLogo({ provider, size }: { provider: BackupProviderId | null; size: number }) {
  const color = provider ? COLORS[provider] : null
  return (
    <span
      aria-hidden="true"
      data-branded={color !== null || undefined}
      style={{ width: size, height: size, backgroundColor: color ?? undefined }}
      className="grid shrink-0 place-items-center rounded-full bg-bubble text-sm font-semibold text-soft data-branded:text-white"
    >
      {provider ? [...strings().backup.providers[provider].name][0] : <Icon name="laptop" size={size / 2} />}
    </span>
  )
}

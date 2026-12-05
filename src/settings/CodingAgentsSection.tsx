import { use } from 'react'
import type { CodingAgentView } from '../../shared/bridge'
import { strings } from '../../shared/strings'
import type { Loaded } from '../ipcErrorMessage'
import { SettingsRow, SettingsSection } from './SettingsSection'

/** The coding agents found on this computer, then the supported ones it does not have, in one line. */
export function CodingAgentsSection({ loading }: { loading: Promise<Loaded<CodingAgentView[]>> }) {
  const words = strings().settings.tools
  const loaded = use(loading)
  if (loaded.kind === 'failed') return <CodingAgentsCard text={loaded.message} />
  if (loaded.value.length === 0) return null
  const missing = loaded.value.flatMap((agent) => (agent.kind === 'missing' ? [agent.name] : []))
  return (
    <SettingsSection title={words.codingAgents}>
      {loaded.value.map(
        (agent) =>
          agent.kind === 'installed' && (
            <SettingsRow key={agent.id} label={agent.name} hint={agent.path}>
              <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted">
                <i className="size-1.5 rounded-full bg-accent" />
                {agent.version || words.codingAgentReady}
              </span>
            </SettingsRow>
          ),
      )}
      {missing.length > 0 && <p className="px-5 py-3.5 text-xs text-muted">{words.codingAgentsMissing(missing)}</p>}
    </SettingsSection>
  )
}

export function CodingAgentsCard({ text }: { text: string }) {
  return (
    <SettingsSection title={strings().settings.tools.codingAgents}>
      <p className="px-5 py-3.5 text-sm text-muted">{text}</p>
    </SettingsSection>
  )
}

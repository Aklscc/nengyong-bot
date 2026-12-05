import type { CodingAgentView, McpServerView } from '../../shared/bridge'
import { CONNECTORS, type Connector } from '../../shared/connectors'

type InstalledAgent = Extract<CodingAgentView, { kind: 'installed' }>

/** One added connector: a coding agent the user added, or a configured MCP server, named as the directory names it. */
export type ConnectorEntry =
  | { kind: 'cli'; key: string; id: string; name: string; agent: InstalledAgent }
  | { kind: 'mcp'; key: string; id: string; name: string; server: McpServerView }

export function entriesOf(agents: CodingAgentView[], servers: McpServerView[]): ConnectorEntry[] {
  return [
    ...agents.flatMap((agent): ConnectorEntry[] =>
      agent.kind === 'installed' && agent.isAdded
        ? [{ kind: 'cli', key: `cli:${agent.id}`, id: agent.id, name: agent.name, agent }]
        : [],
    ),
    ...servers.map((server): ConnectorEntry => {
      const name = connectorOf(server.name)?.name ?? server.name
      return { kind: 'mcp', key: `mcp:${server.name}`, id: server.name, name, server }
    }),
  ]
}

/** The coding agents on this computer the user has not added. */
export const foundAgents = (agents: CodingAgentView[]) =>
  agents.flatMap((agent) => (agent.kind === 'installed' && !agent.isAdded ? [agent] : []))

export const connectorOf = (id: string): Connector | undefined => CONNECTORS.find((connector) => connector.id === id)

export const statusOf = (entry: ConnectorEntry) => (entry.kind === 'cli' ? 'ready' : entry.server.kind)

/** The key of the entry a connector of the directory becomes once added. */
export const keyOf = (connector: Connector) => `${connector.kind}:${connector.id}`

export const isAdded = (connector: Connector, agents: CodingAgentView[], servers: McpServerView[]) =>
  connector.kind === 'cli'
    ? agents.some((agent) => agent.id === connector.id && agent.kind === 'installed' && agent.isAdded)
    : servers.some((server) => server.name === connector.id)

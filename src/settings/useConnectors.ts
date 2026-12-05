import { useState } from 'react'
import type { CodingAgentView, McpConfigView, NengyongBotBridge } from '../../shared/bridge'
import { ipcErrorMessage } from '../ipcErrorMessage'
import { useReadOnMount } from '../ui/useReadOnMount'

type Bridge = Pick<
  NengyongBotBridge,
  | 'getCodingAgents'
  | 'setCodingAgentAdded'
  | 'getMcpConfig'
  | 'addMcpServers'
  | 'removeMcpServer'
  | 'reconnectMcpServer'
  | 'loginMcpServer'
  | 'cancelMcpLogin'
>

/**
 * The coding agents on this computer and the MCP servers, as the 连接器 page and its dialogs see them: null until read,
 * then whatever each change answers. The MCP servers come once every one has connected or failed.
 */
export function useConnectors(bridge: Bridge) {
  const [agents, setAgents] = useState<CodingAgentView[] | null>(null)
  const [mcp, setMcp] = useState<McpConfigView | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const fail = (error: unknown) => setFailure(ipcErrorMessage(error))
  useReadOnMount(bridge.getCodingAgents, setAgents, fail)
  useReadOnMount(bridge.getMcpConfig, setMcp, fail)

  const keep = async (change: Promise<McpConfigView>) => {
    const view = await change
    setMcp(view)
    return view
  }
  return {
    agents,
    mcp,
    failure,
    async setAgentAdded(id: string, isAdded: boolean) {
      setAgents(await bridge.setCodingAgentAdded(id, isAdded))
    },
    async lookForAgents() {
      const found = await bridge.getCodingAgents()
      setAgents(found)
      return found
    },
    addServers: (config: string) => keep(bridge.addMcpServers(config)),
    removeServer: (name: string) => keep(bridge.removeMcpServer(name)),
    reconnectServer: (name: string) => keep(bridge.reconnectMcpServer(name)),
    logInToServer: (name: string) => keep(bridge.loginMcpServer(name)),
    cancelLogin: () => bridge.cancelMcpLogin(),
  }
}

export type Connectors = ReturnType<typeof useConnectors>

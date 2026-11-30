import { type ToolSet, tool } from 'ai'
import { z } from 'zod'
import { MAIN_BOT_ID } from '../shared/bot'
import { checkOwner } from './checkOwner'
import type { Store } from './store'

interface McpToolsContext {
  botId: string
  store: Store
  configured: string[] // names of the MCP servers in the user's config
}

/** The main bot hands out the MCP servers: which ones the tasks of each other bot may use. */
export function mcpChatTools({ botId, store, configured }: McpToolsContext): ToolSet {
  if (botId !== MAIN_BOT_ID || !configured.length) return {}
  return {
    set_mcp_servers: tool({
      description:
        '设定一个 Bot 的后台任务能用哪些 MCP 服务：整份替换，空列表就是一个都不用。没分到的服务，那个 Bot 的聊天和任务里都不会出现。用户要求时才用。你自己的任务总能用全部服务。',
      inputSchema: z.object({
        botId: z.string().describe('要设定的 Bot 的 id'),
        servers: z.array(z.string()).describe(`它能用的服务名，从这些里选：${configured.join('、')}`),
      }),
      execute: async ({ botId: target, servers }) => {
        if (target === MAIN_BOT_ID) throw new Error('你自己的任务总能用全部 MCP 服务，不用设定')
        checkOwner(store, botId, target, '给 Bot 分配 MCP 服务')
        const unknown = servers.filter((name) => !configured.includes(name))
        if (unknown.length)
          throw new Error(`用户没有接入这些 MCP 服务：${unknown.join('、')}。能分的只有：${configured.join('、')}`)
        const mcpServers = [...new Set(servers)]
        store.updateBot(target, { mcpServers })
        return { botId: target, mcpServers }
      },
    }),
  }
}

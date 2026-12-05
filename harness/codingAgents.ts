import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import type { CodingAgentView } from '../shared/bridge'
import type { CodingAgentCli } from './codingAgentCli'
import { CODING_AGENT_CLIS } from './codingAgentClis'
import { IS_WINDOWS } from './command'
import { rereadLoginShellEnv } from './loginShellEnv'
import {
  type CodingAgentOutcome,
  type CodingAgentRun,
  codingAgentEnv,
  isShim,
  launchOf,
  runCodingAgent,
} from './runCodingAgent'

const VERSION_TIMEOUT_MS = 10_000

/** A coding agent CLI found on this computer, as prompts name it and run_coding_agent takes it. */
export interface CodingAgentName {
  id: string
  name: string
  canSetEffort: boolean
}

interface Found {
  cli: CodingAgentCli
  path: string
}

/** The coding agent CLIs on this computer (Claude Code, Codex…): looked for at start and whenever the 工具 page opens. */
export function createCodingAgents() {
  let installed: Found[] = []
  const sessionsInUse = new Set<string>() // the sessions a run is on now, across all tasks
  let search = track(findAll())

  function track(next: Promise<Found[]>): Promise<Found[]> {
    next.then(
      (list) => {
        installed = list
      },
      (error: unknown) => console.error('could not look for coding agents:', error),
    )
    return next
  }

  async function view(): Promise<CodingAgentView[]> {
    // an installer adds its folder to PATH in the shell's profile: read it again to find what was just installed
    search = track(rereadLoginShellEnv().then(findAll))
    const list = await search
    const env = await codingAgentEnv()
    return Promise.all(
      CODING_AGENT_CLIS.map(async (cli): Promise<CodingAgentView> => {
        const match = list.find((item) => item.cli.id === cli.id)
        if (!match) return { kind: 'missing', id: cli.id, name: cli.name }
        return {
          kind: 'installed',
          id: cli.id,
          name: cli.name,
          version: await versionOf(match.path, env),
          path: match.path,
        }
      }),
    )
  }

  async function run(input: CodingAgentRun): Promise<CodingAgentOutcome> {
    const list = await search
    const match = list.find((item) => item.cli.id === input.agentId)
    if (!match)
      throw new Error(
        `这台电脑上没有装 ${input.agentId}，能用的是：${list.map(({ cli }) => cli.id).join('、') || '没有'}`,
      )
    if (input.sessionId && sessionsInUse.has(input.sessionId))
      throw new Error(
        `会话 ${input.sessionId} 正在另一个任务里用着，两个同时接着它，它的记录会乱。等那个任务结束再接着做，或者开一个新会话`,
      )
    const held = new Set<string>()
    const hold = (id: string) => {
      held.add(id)
      sessionsInUse.add(id)
    }
    if (input.sessionId) hold(input.sessionId)
    try {
      return await runCodingAgent(match.cli, match.path, {
        ...input,
        onEvent: (event) => {
          if (event.kind === 'session') hold(event.id)
          input.onEvent(event)
        },
      })
    } finally {
      for (const id of held) sessionsInUse.delete(id)
    }
  }

  return {
    view,
    run,
    /** What was found when last looked, for the chat prompt, which cannot wait. */
    installed: (): CodingAgentName[] => installed.map(({ cli }) => nameOf(cli)),
    /** What the search going on finds, for a task, which waits for it. */
    found: async (): Promise<CodingAgentName[]> => (await search).map(({ cli }) => nameOf(cli)),
  }
}

/** What tasks and prompts use; the 工具 page reads `view` off the whole. */
export type CodingAgents = Pick<ReturnType<typeof createCodingAgents>, 'installed' | 'found' | 'run'>

const nameOf = ({ id, name, canSetEffort }: CodingAgentCli): CodingAgentName => ({ id, name, canSetEffort })

async function findAll(): Promise<Found[]> {
  const searchPath = (await codingAgentEnv()).PATH ?? ''
  return CODING_AGENT_CLIS.flatMap((cli) => {
    const file = findBinary(cli.binary, searchPath)
    // cmd.exe would mangle a prompt given as an argument to a .cmd: such a CLI cannot be run here
    if (!file || (isShim(file) && !cli.isPromptOnStdin)) return []
    return [{ cli, path: file }]
  })
}

function findBinary(name: string, searchPath: string): string | undefined {
  const extensions = IS_WINDOWS ? ['.exe', '.cmd', '.bat'] : ['']
  for (const dir of searchPath.split(path.delimiter).filter(Boolean))
    for (const extension of extensions) {
      const file = path.join(dir, name + extension)
      if (isExecutable(file)) return file
    }
  return undefined
}

function isExecutable(file: string): boolean {
  try {
    fs.accessSync(file, fs.constants.X_OK)
    return fs.statSync(file).isFile()
  } catch {
    return false // not there, or not runnable: either way not this one
  }
}

async function versionOf(file: string, env: NodeJS.ProcessEnv): Promise<string> {
  try {
    const launch = launchOf(file, ['--version'])
    const { stdout } = await promisify(execFile)(launch.command, launch.args, {
      timeout: VERSION_TIMEOUT_MS,
      env,
      shell: launch.shell,
      windowsHide: true,
    })
    return stdout.match(/\d+\.\d+[\w.+-]*/)?.[0] ?? ''
  } catch (error) {
    console.error(`could not read the version of ${file}:`, error)
    return ''
  }
}

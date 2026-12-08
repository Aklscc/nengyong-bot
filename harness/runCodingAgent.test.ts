// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { codingAgentEnv } from './runCodingAgent'

vi.mock('./command', async (importOriginal) => ({ ...(await importOriginal<object>()), IS_WINDOWS: true }))
vi.mock('./loginShellEnv', () => ({ loginShellEnv: async () => undefined }))

afterEach(() => vi.unstubAllEnvs())

it('gives the search path as PATH on Windows, where the system names it Path', async () => {
  vi.stubEnv('PATH', undefined)
  vi.stubEnv('Path', 'C:\\Users\\me\\AppData\\Roaming\\npm')
  const env = await codingAgentEnv()
  expect(env.PATH).toBe('C:\\Users\\me\\AppData\\Roaming\\npm')
  expect(Object.keys(env).filter((name) => name.toUpperCase() === 'PATH')).toEqual(['PATH'])
})

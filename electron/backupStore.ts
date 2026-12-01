import fs from 'node:fs'
import path from 'node:path'

/**
 * A place that keeps backups: a folder on this computer, a WebDAV folder or an object storage bucket. Names are relative
 * to its top and use /: `key.json`, `snapshots/<day>`, `blobs/<name>`. Every method throws a readable reason.
 */
export interface BackupStore {
  check: () => Promise<void> // reaches the place and makes its folders
  list: (folder: 'snapshots' | 'blobs') => Promise<string[]> // the names in it; none when it is not there yet
  read: (name: string) => Promise<Buffer | null> // a small file; null when there is none
  write: (name: string, data: Buffer) => Promise<void>
  upload: (name: string, file: string) => Promise<void> // a file of any size, from this computer
  download: (name: string, file: string) => Promise<void>
  remove: (name: string) => Promise<void> // nothing when it is already gone
}

/** The backups on this computer, in `root`. Writes land under a temporary name first, so a stop halfway leaves no half file. */
export function createFolderStore(root: string): BackupStore {
  const pathOf = (name: string) => path.join(root, ...name.split('/'))
  const place = async (name: string, write: (temporary: string) => Promise<void>) => {
    const target = pathOf(name)
    await fs.promises.mkdir(path.dirname(target), { recursive: true })
    const temporary = `${target}.part`
    await write(temporary)
    await fs.promises.rename(temporary, target)
  }
  return {
    async check() {
      await fs.promises.mkdir(path.join(root, 'snapshots'), { recursive: true })
      await fs.promises.mkdir(path.join(root, 'blobs'), { recursive: true })
    },
    async list(folder) {
      const names = await fs.promises.readdir(path.join(root, folder)).catch(ifMissing([]))
      return names.filter((name) => !name.endsWith('.part'))
    },
    read: (name) => fs.promises.readFile(pathOf(name)).catch(ifMissing(null)),
    write: (name, data) => place(name, (temporary) => fs.promises.writeFile(temporary, data)),
    upload: (name, file) => place(name, (temporary) => fs.promises.copyFile(file, temporary)),
    download: (name, file) => fs.promises.copyFile(pathOf(name), file),
    remove: (name) => fs.promises.rm(pathOf(name), { force: true }),
  }
}

/** A catch that answers `fallback` for a file that is not there, and throws anything else on. */
export const ifMissing =
  <T>(fallback: T) =>
  (error: unknown): T => {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return fallback
    throw error
  }

import fs from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import { pipeline } from 'node:stream/promises'
import { strings } from '../shared/strings'

const IDLE_TIMEOUT_MS = 60_000

interface Request {
  method: string
  url: URL
  headers: Record<string, string>
  body?: Buffer | { file: string; bytes: number }
  toFile?: string // a 2xx answer's body is written here instead of being returned
}

interface Response {
  status: number
  body: Buffer
}

/**
 * One HTTP request of a backup. node:http rather than fetch: an upload streams a file of any size with its
 * Content-Length, which object storage requires and fetch does not let a stream body carry.
 * Throws a readable reason when the server cannot be reached; any status comes back for the caller to read.
 */
export function httpRequest({ method, url, headers, body, toFile }: Request): Promise<Response> {
  const bytes = body === undefined ? 0 : Buffer.isBuffer(body) ? body.length : body.bytes
  const client = url.protocol === 'http:' ? http : https
  return new Promise((resolve, reject) => {
    const request = client.request(
      url,
      { method, headers: { ...headers, 'content-length': String(bytes) }, timeout: IDLE_TIMEOUT_MS },
      (response) => {
        const status = response.statusCode ?? 0
        if (toFile && status >= 200 && status < 300) {
          pipeline(response, fs.createWriteStream(toFile)).then(
            () => resolve({ status, body: Buffer.alloc(0) }),
            reject,
          )
          return
        }
        const chunks: Buffer[] = []
        response.on('data', (chunk: Buffer) => chunks.push(chunk))
        response.on('end', () => resolve({ status, body: Buffer.concat(chunks) }))
        response.on('error', (error) => reject(networkError(error, url.host)))
      },
    )
    request.on('timeout', () => request.destroy(new Error(strings().backup.errors.timeout(url.host))))
    request.on('error', (error) => reject(networkError(error, url.host)))
    if (body === undefined || Buffer.isBuffer(body)) return request.end(body)
    pipeline(fs.createReadStream(body.file), request).catch((error) => reject(networkError(error, url.host)))
  })
}

function networkError(error: Error, host: string): Error {
  const code = 'code' in error ? String(error.code) : ''
  if (/CERT|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code)) return new Error(strings().backup.errors.certificate(host))
  if (error.message === strings().backup.errors.timeout(host)) return error
  return new Error(strings().backup.errors.cannotReach(host), { cause: error })
}

/** The text of an XML element, its five predefined entities decoded: what WebDAV and object storage answers hold. */
export const decodeXml = (text: string) =>
  text.replace(
    /&(amp|lt|gt|quot|apos);/g,
    (_, entity: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[entity] ?? '',
  )

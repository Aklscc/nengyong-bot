import crypto from 'node:crypto'
import fs from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { BACKUP_PROVIDERS, type BackupConnection, type BackupProviderId } from '../shared/backup'
import { strings } from '../shared/strings'
import { decodeXml, httpRequest } from './backupHttp'
import type { BackupStore } from './backupStore'

type ObjectStorageConnection = Extract<BackupConnection, { kind: 'object-storage' }>

const EMPTY_HASH = crypto.createHash('sha256').digest('hex')
const LIST_PAGE = '1000'

/**
 * Backups in a bucket of Alibaba Cloud OSS, Tencent Cloud COS or Volcengine TOS, through the S3-compatible API each
 * offers: virtual-hosted addresses, requests signed with AWS Signature Version 4 under the bucket's region id.
 */
export function createObjectStore(
  provider: BackupProviderId,
  connection: ObjectStorageConnection,
  secret: string,
): BackupStore {
  const known = BACKUP_PROVIDERS[provider]
  if (known.kind !== 'object-storage') throw new Error(strings().backup.errors.unknownTarget)
  const host = `${connection.bucket}.${known.host(connection.region)}`
  const prefix = connection.folder
    .split('/')
    .filter(Boolean)
    .map((folder) => `${folder}/`)
    .join('')

  const send = async (
    method: string,
    key: string,
    {
      query = {},
      body,
      toFile,
    }: { query?: Record<string, string>; body?: Buffer | { file: string; bytes: number }; toFile?: string } = {},
  ) => {
    const path = `/${key.split('/').map(encodeRfc3986).join('/')}`
    const payloadHash =
      body === undefined ? EMPTY_HASH : Buffer.isBuffer(body) ? sha256(body) : await fileHash(body.file)
    const headers = signV4({
      method,
      host,
      path,
      query,
      headers: {},
      payloadHash,
      accessKeyId: connection.accessKeyId,
      secret,
      region: connection.region,
      now: new Date(),
    })
    const search = canonicalQuery(query)
    const url = new URL(`https://${host}${path}${search ? `?${search}` : ''}`)
    const response = await httpRequest({ method, url, headers, body, toFile })
    return { ...response, isOk: response.status >= 200 && response.status < 300 }
  }

  const listKeys = async (under: string, limit: string): Promise<string[]> => {
    const keys: string[] = []
    let token: string | null = null
    do {
      const query: Record<string, string> = { 'list-type': '2', prefix: under, 'max-keys': limit }
      if (token) query['continuation-token'] = token
      const { status, body, isOk } = await send('GET', '', { query })
      if (!isOk) throw storageError(status, body)
      const xml = body.toString('utf8')
      keys.push(...[...xml.matchAll(/<Key>([^<]*)<\/Key>/g)].map((match) => decodeXml(match[1] ?? '')))
      token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
        ? decodeXml(/<NextContinuationToken>([^<]*)</.exec(xml)?.[1] ?? '')
        : null
    } while (token && limit === LIST_PAGE)
    return keys
  }

  return {
    check: async () => {
      await listKeys(prefix, '1')
    },
    async list(folder) {
      const under = `${prefix}${folder}/`
      return (await listKeys(under, LIST_PAGE))
        .map((key) => key.slice(under.length))
        .filter((name) => name && !name.includes('/'))
    },
    async read(name) {
      const { status, body, isOk } = await send('GET', prefix + name)
      if (status === 404) return null
      if (!isOk) throw storageError(status, body)
      return body
    },
    async write(name, data) {
      const { status, body, isOk } = await send('PUT', prefix + name, { body: data })
      if (!isOk) throw storageError(status, body)
    },
    async upload(name, file) {
      const { size } = await fs.promises.stat(file)
      const { status, body, isOk } = await send('PUT', prefix + name, { body: { file, bytes: size } })
      if (!isOk) throw storageError(status, body)
    },
    async download(name, file) {
      const { status, body, isOk } = await send('GET', prefix + name, { toFile: file })
      if (!isOk) throw storageError(status, body)
    },
    async remove(name) {
      const { status, body, isOk } = await send('DELETE', prefix + name)
      if (!isOk && status !== 404) throw storageError(status, body)
    },
  }
}

interface SignRequest {
  method: string
  host: string
  path: string // already encoded
  query: Record<string, string>
  headers: Record<string, string> // signed besides host, x-amz-content-sha256 and x-amz-date; lower-case names
  payloadHash: string
  accessKeyId: string
  secret: string
  region: string
  now: Date
}

/** The headers of a request signed with AWS Signature Version 4 for S3, Authorization included. */
export function signV4(request: SignRequest): Record<string, string> {
  const amzDate = request.now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
  const day = amzDate.slice(0, 8)
  const headers: Record<string, string> = {
    ...request.headers,
    host: request.host,
    'x-amz-content-sha256': request.payloadHash,
    'x-amz-date': amzDate,
  }
  const names = Object.keys(headers).sort()
  const signedHeaders = names.join(';')
  const canonicalRequest = [
    request.method,
    request.path,
    canonicalQuery(request.query),
    names.map((name) => `${name}:${(headers[name] ?? '').trim()}\n`).join(''),
    signedHeaders,
    request.payloadHash,
  ].join('\n')
  const scope = `${day}/${request.region}/s3/aws4_request`
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(Buffer.from(canonicalRequest))].join('\n')
  const signingKey = ['aws4_request', 's3', request.region, day].reduceRight<Buffer>(
    (key, part) => hmac(key, part),
    Buffer.from(`AWS4${request.secret}`),
  )
  const signature = hmac(signingKey, stringToSign).toString('hex')
  return {
    ...headers,
    authorization: `AWS4-HMAC-SHA256 Credential=${request.accessKeyId}/${scope},SignedHeaders=${signedHeaders},Signature=${signature}`,
  }
}

const canonicalQuery = (query: Record<string, string>) =>
  Object.keys(query)
    .sort()
    .map((key) => `${encodeRfc3986(key)}=${encodeRfc3986(query[key] ?? '')}`)
    .join('&')

const encodeRfc3986 = (text: string) =>
  encodeURIComponent(text).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)

const hmac = (key: Buffer, text: string) => crypto.createHmac('sha256', key).update(text).digest()
const sha256 = (data: Buffer) => crypto.createHash('sha256').update(data).digest('hex')

async function fileHash(file: string): Promise<string> {
  const hash = crypto.createHash('sha256')
  await pipeline(fs.createReadStream(file), hash)
  return hash.digest('hex')
}

function storageError(status: number, body: Buffer): Error {
  const words = strings().backup.errors
  const code = /<Code>([^<]+)<\/Code>/.exec(body.toString('utf8'))?.[1]
  switch (code) {
    case 'InvalidAccessKeyId':
      return new Error(words.accessKey)
    case 'SignatureDoesNotMatch':
      return new Error(words.signature)
    case 'AccessDenied':
      return new Error(words.accessDenied)
    case 'NoSuchBucket':
    case 'PermanentRedirect':
    case 'AuthorizationHeaderMalformed':
      return new Error(words.noBucket)
    case undefined:
      return new Error(status === 429 || status === 503 ? words.tooMany : words.httpStatus(status))
    default:
      return new Error(words.storageError(code))
  }
}

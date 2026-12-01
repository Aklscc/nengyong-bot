// @vitest-environment node
import { expect, it } from 'vitest'
import { signV4 } from './objectStore'

// the examples of Amazon's "Authenticating Requests: Using the Authorization Header (AWS Signature Version 4)"
const EXAMPLE = {
  host: 'examplebucket.s3.amazonaws.com',
  accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
  secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  region: 'us-east-1',
  now: new Date('2013-05-24T00:00:00Z'),
  payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
}

it('signs a GET of an object the way Amazon documents it', () => {
  const headers = signV4({ ...EXAMPLE, method: 'GET', path: '/test.txt', query: {}, headers: { range: 'bytes=0-9' } })
  expect(headers.authorization).toBe(
    'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request,SignedHeaders=host;range;x-amz-content-sha256;x-amz-date,Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41',
  )
})

it('signs a listing with its query the way Amazon documents it', () => {
  const headers = signV4({ ...EXAMPLE, method: 'GET', path: '/', query: { 'max-keys': '2', prefix: 'J' }, headers: {} })
  expect(headers.authorization).toContain('Signature=34b48302e7b5fa45bde8084f4b7868a86f0a534bc59db6670ed5711ef69dc6f7')
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { verifyQuoteTurnstile, quoteFormFailure } from '../src/utils/quote-turnstile.mjs'

const config = { secret: 'private-unit-fixture', siteKey: 'public-unit-fixture', siteOrigin: 'https://aerotrade.app' }
const response = (body, status = 200) => new Response(JSON.stringify(body), { status })

test('only a successful server verification for the quote action and canonical host is accepted', async () => {
  const calls = []
  const verify = (body) => verifyQuoteTurnstile('visitor-token', { ...config, fetchImpl: async (url, options) => {
    calls.push({ url, options })
    return response(body)
  } })
  assert.equal(await verify({ success: true, hostname: 'aerotrade.app', action: 'quote_request' }), true)
  for (const body of [
    { success: false, 'error-codes': ['invalid-input-response'] },
    { success: false, 'error-codes': ['timeout-or-duplicate'] },
    { success: true, hostname: 'attacker.example', action: 'quote_request' },
    { success: true, hostname: 'aerotrade.app', action: 'other_form' },
    { success: true, hostname: 'aerotrade.app' },
    { success: 'true', hostname: 'aerotrade.app', action: 'quote_request' },
  ]) assert.equal(await verify(body), false)
  assert.equal(calls[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
  assert.deepEqual(JSON.parse(calls[0].options.body), { secret: config.secret, response: 'visitor-token' })
  assert.equal(calls[0].options.cache, 'no-store')
})

test('missing, malformed or oversized tokens and absent configuration never call the provider', async () => {
  let calls = 0
  const fetchImpl = async () => { calls++; throw Error('Must not call') }
  for (const token of [null, '', '  ', 'a'.repeat(2049), new File(['x'], 'fake-token')]) {
    assert.equal(await verifyQuoteTurnstile(token, { ...config, fetchImpl }), false)
  }
  for (const override of [{ secret: '' }, { siteKey: '' }, { siteOrigin: 'invalid' }]) {
    assert.equal(await verifyQuoteTurnstile('token', { ...config, ...override, fetchImpl }), false)
  }
  assert.equal(calls, 0)
})

test('provider errors, invalid JSON and network failures cannot pass verification', async () => {
  for (const fetchImpl of [
    async () => response({ success: true }, 503),
    async () => new Response('invalid-json'),
    async () => { throw new DOMException('Timed out', 'TimeoutError') },
  ]) assert.equal(await verifyQuoteTurnstile('token', { ...config, fetchImpl }), false)
})

test('official test keys are rejected on the production hostname, even with a passing response', async () => {
  let calls = 0
  const fetchImpl = async () => { calls++; return response({ success: true, hostname: 'example.com', metadata: { result_with_testing_key: true } }) }
  const keys = { secret: '1x0000000000000000000000000000000AA', siteKey: '1x00000000000000000000AA' }
  assert.equal(await verifyQuoteTurnstile('XXXX.DUMMY.TOKEN.XXXX', { ...config, ...keys, fetchImpl }), false)
  assert.equal(calls, 0)
  assert.equal(await verifyQuoteTurnstile('XXXX.DUMMY.TOKEN.XXXX', { ...config, ...keys, siteOrigin: 'http://127.0.0.1:4333', fetchImpl }), true)
  assert.equal(calls, 1)
  assert.equal(await verifyQuoteTurnstile('token', { ...config, siteOrigin: 'http://127.0.0.1:4333', fetchImpl }), false)
})

test('a failed attempt retains form details and consent but returns no challenge, attribution or secret', () => {
  const form = new FormData()
  form.set('name', 'Íkaro Pilot')
  form.set('notes', 'Need a balloon.\nKeep this second line.')
  form.set('email', 'qa@example.invalid')
  form.set('manufacturer_preference', 'schroeder')
  form.set('equipment_type', 'burner')
  form.set('privacy_consent', 'on')
  form.set('cf-turnstile-response', 'used-token')
  form.set('TURNSTILE_SECRET_KEY', 'do-not-return')
  form.set('attribution_visitor_id', 'private-attribution')
  const result = quoteFormFailure(form, 'Retry', 2)
  assert.equal(result.attempt, 3)
  assert.equal(result.values.name, 'Íkaro Pilot')
  assert.equal(result.values.notes, 'Need a balloon.\nKeep this second line.')
  assert.equal(result.values.privacy_consent, 'on')
  assert.equal(result.values.equipment_type, 'burner')
  assert.ok(!JSON.stringify(result).includes('used-token'))
  assert.ok(!JSON.stringify(result).includes('do-not-return'))
  assert.ok(!JSON.stringify(result).includes('private-attribution'))
})

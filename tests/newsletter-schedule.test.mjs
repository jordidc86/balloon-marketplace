import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { newsletterScheduleContext, enqueueScheduledNewsletter, runScheduledNewsletter } from '../src/utils/newsletter-schedule.mjs'

const now = new Date('2026-12-16T09:13:00Z')
const secret = 'fixture-only-not-a-credential'
const request = (body = newsletterScheduleContext(now), authorization = `Bearer ${secret}`) => new Request('https://aerotrade.app/.netlify/functions/newsletter-background', {
  method: 'POST', headers: { authorization }, body: JSON.stringify(body),
})

test('newsletter has one recurring timer; off-edition and premature calls do not enqueue', async () => {
  const workflow = fs.readFileSync(new URL('../.github/workflows/newsletter.yml', import.meta.url), 'utf8')
  assert.doesNotMatch(workflow, /^\s*(?:schedule|cron):/m)
  assert.match(workflow, /workflow_dispatch:/)
  assert.match(workflow, /name: production-newsletter/)
  const timer = fs.readFileSync(new URL('../netlify/functions/newsletter-scheduled.mjs', import.meta.url), 'utf8')
  assert.match(timer, /schedule: '13 9 1,16 \* \*'/)
  for (const date of ['2026-12-08T09:13:00Z', '2026-12-16T09:12:59Z', 'bad-date']) {
    assert.equal(newsletterScheduleContext(new Date(date)), null)
    const result = await enqueueScheduledNewsletter({ secret, now: new Date(date), fetcher: () => assert.fail('Unexpected enqueue') })
    assert.equal(result.status, 200)
  }
})

test('queue acceptance is distinct from delivery and an ambiguous enqueue is never repeated', async () => {
  let calls = 0
  const result = await enqueueScheduledNewsletter({ secret, now, fetcher: async (url, options) => {
    calls++
    assert.equal(url, 'https://aerotrade.app/.netlify/functions/newsletter-background')
    assert.equal(options.headers.Authorization, `Bearer ${secret}`)
    assert.deepEqual(JSON.parse(options.body), newsletterScheduleContext(now))
    return new Response(null, { status: 202 })
  } })
  assert.equal(result.status, 202)
  assert.match(await result.text(), /Queued; email acceptance/)
  const failed = await enqueueScheduledNewsletter({ secret, now, fetcher: async () => { calls++; throw Error('timeout') } })
  assert.equal(failed.status, 502)
  assert.equal(calls, 2)
  assert.equal((await enqueueScheduledNewsletter({ now, fetcher: () => assert.fail('Missing secret') })).status, 500)
})

test('worker is authenticated, edition-bound and cannot catch up or change recipients', async () => {
  const result = await runScheduledNewsletter({ request: request(), secret, now, fetcher: async (url, options) => {
    assert.equal(options.headers.Authorization, `Bearer ${secret}`)
    assert.equal(url.origin, 'https://aerotrade.app')
    assert.equal(url.pathname, '/api/cron/newsletter')
    assert.deepEqual(Object.fromEntries(url.searchParams), { days: '15', mix: 'true', source: 'schedule', periodKey: '2026-12-16' })
    return Response.json({ success: true, sentCount: 29, failedCount: 0 })
  } })
  assert.deepEqual(result, { periodKey: '2026-12-16', success: true, duplicate: false, sentCount: 29 })
  for (const args of [
    { request: request(undefined, 'Bearer wrong') },
    { request: request({ periodKey: '2026-12-01', scheduledAt: '2026-12-01T09:13:00Z' }) },
    { request: request({ periodKey: '2026-12-16', scheduledAt: '2026-12-16T12:00:00Z' }) },
  ]) await assert.rejects(runScheduledNewsletter({ secret, now, ...args, fetcher: () => assert.fail('Invalid invocation dispatched') }))
})

test('worker honours durable duplicate results and blocks partial, running and uncertain editions', async () => {
  const duplicate = await runScheduledNewsletter({ request: request(), secret, now,
    fetcher: async () => Response.json({ success: true, duplicate: true, run: { status: 'sent', sent_count: 29, failed_count: 0 } }) })
  assert.equal(duplicate.duplicate, true)
  assert.equal(duplicate.sentCount, 29)
  for (const status of ['partial', 'running', 'audit_uncertain', 'failed']) {
    let attempts = 0
    await assert.rejects(runScheduledNewsletter({ request: request(), secret, now, fetcher: async () => {
      attempts++
      return Response.json({ success: true, duplicate: true, run: { status, failed_count: status === 'partial' ? 1 : 0 } })
    } }), /not verified sent/)
    assert.equal(attempts, 1)
  }
})

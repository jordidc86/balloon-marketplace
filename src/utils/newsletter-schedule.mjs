import { timingSafeEqual } from 'node:crypto'

const origin = 'https://aerotrade.app'

export function newsletterScheduleContext(now = new Date()) {
  if (!Number.isFinite(now.getTime()) || ![1, 16].includes(now.getUTCDate())) return null
  if (now.getUTCHours() * 60 + now.getUTCMinutes() < 9 * 60 + 13) return null
  return { periodKey: now.toISOString().slice(0, 10), scheduledAt: now.toISOString() }
}

// The timer only enqueues. The existing newsletter ledger proves email acceptance.
export async function enqueueScheduledNewsletter({ secret, now = new Date(), fetcher = fetch }) {
  if (!secret) return new Response('Missing configuration', { status: 500 })
  const context = newsletterScheduleContext(now)
  if (!context) return new Response('Not a newsletter edition time', { status: 200 })
  try {
    const queued = await fetcher(`${origin}/.netlify/functions/newsletter-background`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(context), signal: AbortSignal.timeout(15000),
    })
    if (queued.status !== 202) throw new Error('Queue acceptance unverified')
    return new Response('Queued; email acceptance is verified by newsletter_runs', { status: 202 })
  } catch {
    return new Response('Dispatch unverified; inspect the edition ledger before retrying', { status: 502 })
  }
}

export async function runScheduledNewsletter({ request, secret, now = new Date(), fetcher = fetch }) {
  const actual = Buffer.from(request.headers.get('authorization') || '')
  const expected = Buffer.from(`Bearer ${secret}`)
  if (!secret || request.method !== 'POST' || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new Error('Unauthorized newsletter worker invocation')
  }
  const raw = await request.text()
  if (raw.length > 512) throw new Error('Invalid newsletter schedule payload')
  const input = JSON.parse(raw)
  const scheduled = newsletterScheduleContext(new Date(input.scheduledAt))
  const current = newsletterScheduleContext(now)
  if (!scheduled || !current || scheduled.periodKey !== current.periodKey
      || input.periodKey !== current.periodKey || Date.parse(input.scheduledAt) > now.getTime() + 60000) {
    throw new Error('Stale or invalid newsletter edition; no catch-up send')
  }
  const url = new URL('/api/cron/newsletter', origin)
  url.search = new URLSearchParams({ days: '15', mix: 'true', source: 'schedule', periodKey: current.periodKey }).toString()
  const response = await fetcher(url, {
    headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(180000),
  })
  const body = await response.json()
  const failed = Number(body.failedCount ?? body.run?.failed_count ?? 0)
  if (!response.ok || body.success !== true || failed !== 0
      || (body.duplicate && body.run?.status !== 'sent')) {
    // No whole-batch retry here. The endpoint keeps running/partial/uncertain editions locked.
    throw new Error('Newsletter edition is not verified sent; inspect newsletter_runs and recipients')
  }
  return { periodKey: current.periodKey, success: true, duplicate: body.duplicate === true,
    sentCount: Number(body.sentCount ?? body.run?.sent_count ?? 0) }
}

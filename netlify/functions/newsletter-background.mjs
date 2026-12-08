import { runScheduledNewsletter } from '../../src/utils/newsletter-schedule.mjs'

export const config = { background: true }
export default async function newsletterBackground(request) {
  const result = await runScheduledNewsletter({ request, secret: process.env.CRON_SECRET })
  console.log(JSON.stringify({ kind: 'newsletter_edition', ...result }))
}

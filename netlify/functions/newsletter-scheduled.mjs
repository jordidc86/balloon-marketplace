import { enqueueScheduledNewsletter } from '../../src/utils/newsletter-schedule.mjs'

// Single recurring owner; GitHub retains manual, environment-approved runs only.
export const config = { schedule: '13 9 1,16 * *' }
export default async function newsletterScheduled() {
  const response = await enqueueScheduledNewsletter({ secret: process.env.CRON_SECRET })
  console.log(JSON.stringify({ kind: 'newsletter_queue', status: response.status }))
  return response
}

const endpoint = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const testSiteKeys = new Set(['1x00000000000000000000AA', '2x00000000000000000000AB', '1x00000000000000000000BB', '2x00000000000000000000BB', '3x00000000000000000000FF'])
const testSecrets = new Set(['1x0000000000000000000000000000000AA', '2x0000000000000000000000000000000AA', '3x0000000000000000000000000000000AA'])

export async function verifyQuoteTurnstile(token, { secret, siteKey, siteOrigin, fetchImpl = fetch }) {
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) return false
  if (!secret || !siteKey) return false
  let hostname
  try { hostname = new URL(siteOrigin).hostname } catch { return false }
  // Official dummy keys are useful only in the isolated loopback application.
  // No environment flag can turn a production hostname into a test bypass.
  const usesTestKey = testSiteKeys.has(siteKey) || testSecrets.has(secret)
  const localTest = ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
    && testSiteKeys.has(siteKey) && testSecrets.has(secret)
  if (usesTestKey && !localTest) return false
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    if (!response.ok) return false
    const result = await response.json()
    if (result?.success !== true) return false
    if (localTest) return result.hostname === 'example.com' && result.metadata?.result_with_testing_key === true
    return result.hostname === hostname && result.action === 'quote_request'
  } catch {
    return false
  }
}

// Only the visitor's bounded form values return to the same page on failure.
// No verification token, provider secret or personal details enter a URL.
export function quoteFormFailure(form, error, previousAttempt = 0) {
  const limits = {
    name: 120, email: 320, phone: 50, country: 80, manufacturer_preference: 30,
    equipment_type: 40, requested_equipment: 200, requested_country: 100,
    volume_or_capacity: 120, intended_use: 40, budget_range: 30, timeline: 30,
    colors_or_branding: 1000, notes: 2000, privacy_consent: 3,
  }
  /** @type {Record<string, string>} */
  const values = {}
  for (const [field, max] of Object.entries(limits)) {
    const value = form.get(field)
    if (typeof value === 'string') values[field] = value.slice(0, max)
  }
  const attempt = Number.isSafeInteger(previousAttempt) ? Math.min(previousAttempt + 1, 1_000_000_000) : 1
  return { error, values, attempt }
}

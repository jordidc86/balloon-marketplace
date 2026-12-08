import { buyerEarlyAccessProduct } from './paid-product-labels.mjs'
import { createHash } from 'node:crypto'

const premiumCheckoutSources = ['signup', 'pricing', 'dashboard', 'admin']

export function premiumCheckoutIdempotencyKey({userId,source,successUrl,cancelUrl,now=Date.now()}) {
  const journey=createHash('sha256').update(JSON.stringify([successUrl,cancelUrl])).digest('hex').slice(0,16)
  return `premium-${source}-${userId}-${Math.floor(now/600000)}-${journey}`
}

function trustedPath(value, fallback) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : fallback
}

export function buildPremiumCheckoutParams({
  userId,
  userEmail,
  stripeCustomerId,
  origin,
  source,
  successPath,
  cancelPath,
}) {
  if (!premiumCheckoutSources.includes(source)) throw new Error('Invalid Premium checkout source')
  if (typeof userId !== 'string' || !userId.trim()) throw new Error('Missing Premium checkout user')
  const safeOrigin = new URL(origin).origin
  const safeSuccessPath = trustedPath(successPath, '/dashboard?premium_payment=processing')
  const safeCancelPath = trustedPath(cancelPath, '/dashboard?premium_payment=canceled')

  const metadata = {
    type: 'premium_subscription',
    user_id: userId,
    intent_version: '1',
    checkout_source: source,
  }

  return {
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: 'eur',
        product_data: {
          name: buyerEarlyAccessProduct.publicName,
          description: 'Annual membership: new AeroTrade listing alerts, up to five saved searches with daily matching alerts, and 48-hour early access to promoted listings.',
        },
        unit_amount: 999,
        recurring: { interval: 'year' },
      },
      quantity: 1,
    }],
    customer: stripeCustomerId || undefined,
    customer_email: stripeCustomerId ? undefined : userEmail,
    metadata,
    subscription_data: { metadata },
    mode: 'subscription',
    success_url: `${safeOrigin}${safeSuccessPath}`,
    cancel_url: `${safeOrigin}${safeCancelPath}`,
  }
}

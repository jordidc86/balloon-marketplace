'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { getApplicationOrigin } from '@/utils/navigation.mjs'
import { siteUrl } from '@/utils/site'
import { createPremiumMembershipCheckout } from '@/utils/premium-checkout'
import { searchAlertReturnPath } from '@/utils/search-alert-onboarding.mjs'

export async function createPremiumCheckout(form:FormData) {
  const supabase = await createClient()
  const returnPath=searchAlertReturnPath(form.get('returnTo'))
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?redirectTo='+encodeURIComponent('/pricing?returnTo='+encodeURIComponent(returnPath)))
  }

  const { data: profile } = await supabase
    .from('users')
    .select('is_premium, stripe_customer_id')
    .eq('id', user.id)
    .single()

  if (profile?.is_premium) {
    redirect(returnPath)
  }

  const headersList = await import('next/headers').then(m => m.headers())
  const origin = getApplicationOrigin(headersList.get('origin'), siteUrl)
  const checkout = await createPremiumMembershipCheckout({
    userId: user.id,
    userEmail: user.email || '',
    stripeCustomerId: profile?.stripe_customer_id,
    origin,
    source: 'pricing',
    successPath: returnPath+(returnPath.includes('?')?'&':'?')+'premium_payment=processing',
    cancelPath: '/pricing?canceled=1&returnTo='+encodeURIComponent(returnPath),
  })
  redirect(checkout.url)
}

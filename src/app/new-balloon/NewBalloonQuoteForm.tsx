'use client'

import Link from 'next/link'
import { Send } from 'lucide-react'
import { useActionState, useCallback, useState } from 'react'
import CommercialAttributionFields from '@/components/CommercialAttributionFields'
import QuoteTurnstile from '@/components/QuoteTurnstile'
import { submitNewBalloonQuote, type QuoteFormState } from './actions'

type Props = {
  sourceContext: string
  demandContext: { requested_category: string | null; requested_equipment: string; requested_country: string }
  defaultEquipmentType: string
  manufacturerPreference: string
  selectedManufacturerName: string | null
  turnstileSiteKey: string
  initialError: string | null
}

export default function NewBalloonQuoteForm({ sourceContext, demandContext, defaultEquipmentType, manufacturerPreference, selectedManufacturerName, turnstileSiteKey, initialError }: Props) {
  const initial: QuoteFormState = { error: initialError, values: {}, attempt: 0 }
  const [state, formAction, pending] = useActionState(submitNewBalloonQuote, initial)
  const [verification, setVerification] = useState({ ready: false, attempt: 0 })
  const onVerified = useCallback((ready: boolean) => setVerification({ ready, attempt: state.attempt }), [state.attempt])
  return (
            <form key={state.attempt} action={formAction} className="space-y-5">
              {state.error && <div role="alert" className="border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{state.error}</div>}
              <CommercialAttributionFields />
              <input type="hidden" name="source_context" value={sourceContext} />
              <input type="hidden" name="requested_category" value={demandContext.requested_category || ''} />
              <label className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                Company website
                <input name="company_website" tabIndex={-1} autoComplete="off" />
              </label>
              {(demandContext.requested_equipment || demandContext.requested_category) ? (
                <div className="border border-primary/20 bg-primary/5 p-4 text-sm">
                  <p className="font-semibold">We carried your marketplace search into this request.</p>
                  <p className="mt-1 text-muted-foreground">Confirm or adjust the equipment and configuration below; AeroTrade will use it to prepare the first price direction.</p>
                </div>
              ) : null}
              {selectedManufacturerName ? (
                <div className="border border-primary/20 bg-primary/5 p-4 text-sm">
                  <p className="font-semibold">{selectedManufacturerName} has been carried into this request.</p>
                  <p className="mt-1 text-muted-foreground">You can keep this preference or ask AeroTrade to advise between both manufacturers.</p>
                </div>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Name *
                  <input name="name" defaultValue={state.values.name ?? ''} required className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Email *
                  <input name="email" defaultValue={state.values.email ?? ''} type="email" required className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Phone
                  <input name="phone" defaultValue={state.values.phone ?? ''} type="tel" className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Country
                  <input name="country" defaultValue={state.values.country ?? ''} className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Manufacturer preference
                  <select name="manufacturer_preference" defaultValue={state.values.manufacturer_preference ?? manufacturerPreference} className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary">
                    <option value="advice">Advise me</option>
                    <option value="pasha">Pasha</option>
                    <option value="schroeder">Schroeder</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Equipment type *
                  <select name="equipment_type" required defaultValue={state.values.equipment_type ?? defaultEquipmentType} className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary">
                    <option value="" disabled>Select one...</option>
                    <option value="complete-balloon">Complete balloon</option>
                    <option value="envelope-only">Envelope only</option>
                    <option value="basket">Basket</option>
                    <option value="burner">Burner</option>
                    <option value="bottom-end">Bottom end</option>
                    <option value="cylinder">Cylinder</option>
                    <option value="other-equipment">Other equipment</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                  What are you looking for?
                  <input name="requested_equipment" defaultValue={state.values.requested_equipment ?? demandContext.requested_equipment} placeholder="e.g. Schroeder G42 or a 4-passenger complete balloon" className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                  Preferred delivery / operating country
                  <input name="requested_country" defaultValue={state.values.requested_country ?? demandContext.requested_country} placeholder="e.g. Portugal" className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Volume / capacity
                  <input name="volume_or_capacity" defaultValue={state.values.volume_or_capacity ?? ''} placeholder="e.g. 105,000 cu ft / 4 passengers" className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Intended use
                  <select name="intended_use" defaultValue={state.values.intended_use ?? 'private'} className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary">
                    <option value="private">Private flying</option>
                    <option value="commercial-rides">Commercial rides</option>
                    <option value="advertising">Advertising / branded balloon</option>
                    <option value="competition">Competition</option>
                    <option value="training">Training</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Budget range
                  <select name="budget_range" defaultValue={state.values.budget_range ?? 'not-specified'} className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary">
                    <option value="not-specified">Not specified</option>
                    <option value="under-50k">Under 50k EUR</option>
                    <option value="50k-100k">50k-100k EUR</option>
                    <option value="100k-150k">100k-150k EUR</option>
                    <option value="150k-plus">150k+ EUR</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Timeline
                  <select name="timeline" defaultValue={state.values.timeline ?? 'exploring'} className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary">
                    <option value="exploring">Just exploring</option>
                    <option value="0-3-months">0-3 months</option>
                    <option value="3-6-months">3-6 months</option>
                    <option value="6-12-months">6-12 months</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5 text-sm font-medium">
                Colours, branding or artwork idea
                <textarea name="colors_or_branding" defaultValue={state.values.colors_or_branding ?? ''} rows={3} placeholder="Colours, sponsor/logo idea, style references..." className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
              </label>

              <label className="block space-y-1.5 text-sm font-medium">
                Notes
                <textarea name="notes" defaultValue={state.values.notes ?? ''} rows={4} placeholder="Anything else we should know?" className="w-full border bg-input/50 px-3 py-2 outline-none focus:ring-2 focus:ring-primary" />
              </label>

              <label className="flex items-start gap-3 text-sm text-muted-foreground">
                <input name="privacy_consent" type="checkbox" defaultChecked={state.values.privacy_consent === 'on'} required className="mt-1" />
                <span>I ask AeroTrade to use these details to respond to this quotation request. See the <Link href="/privacy" className="font-semibold text-primary underline">privacy policy</Link>.</span>
              </label>

              <QuoteTurnstile siteKey={turnstileSiteKey} onVerified={onVerified} />
              <button disabled={pending || !verification.ready || verification.attempt !== state.attempt} className="disabled:cursor-not-allowed disabled:opacity-50 inline-flex w-full items-center justify-center gap-2 bg-primary px-5 py-3 font-bold text-primary-foreground hover:bg-primary/90">
                <Send className="h-4 w-4" />
                {pending ? 'Sending your request…' : 'Request Approximate Budget & Visual Concept'}
              </button>
            </form>
  )
}

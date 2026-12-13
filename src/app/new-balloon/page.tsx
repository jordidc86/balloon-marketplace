import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Calculator, Factory } from 'lucide-react'
import { siteUrl, supportEmail } from '@/utils/site'
import { normalizeNewBalloonLeadSource } from '@/utils/new-balloon-lead.mjs'
import { buildNewBalloonServiceJsonLd, serializeJsonLd } from '@/utils/marketplace-seo.mjs'
import { equipmentTypeForCategory, normalizeNewBalloonDemandContext } from '@/utils/new-balloon-request.mjs'
import { getNewBalloonManufacturer, inferNewBalloonManufacturerPreference, normalizeNewBalloonManufacturerPreference } from '@/utils/new-balloon-manufacturers.mjs'
import NewBalloonQuoteForm from './NewBalloonQuoteForm'

export const metadata: Metadata = {
  title: 'New Balloon Quote | AeroTrade Marketplace',
  description: 'Buy a new Pasha or Schroeder hot air balloon through AeroTrade and request an indicative budget and visual concept.',
  alternates: { canonical: '/new-balloon' },
  openGraph: {
    type: 'website',
    siteName: 'AeroTrade',
    title: 'Buy a New Pasha or Schroeder Balloon | AeroTrade',
    description: 'Request an indicative budget and configuration guidance for a factory-new Pasha or Schroeder hot air balloon.',
    url: '/new-balloon',
  },
  twitter: {
    card: 'summary',
    title: 'Buy a New Pasha or Schroeder Balloon | AeroTrade',
    description: 'Request an indicative budget and configuration guidance for a factory-new Pasha or Schroeder hot air balloon.',
  },
}

export default async function NewBalloonPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const success = params.success === 'true'
  const error = typeof params.error === 'string' ? params.error : null
  const sourceContext = normalizeNewBalloonLeadSource(typeof params.source === 'string' ? params.source : 'direct')
  const demandContext = normalizeNewBalloonDemandContext({
    category: typeof params.category === 'string' ? params.category : null,
    query: typeof params.q === 'string' ? params.q : null,
    country: typeof params.country === 'string' ? params.country : null,
  })
  const defaultEquipmentType = equipmentTypeForCategory(demandContext.requested_category)
  const explicitManufacturer = typeof params.manufacturer === 'string' ? params.manufacturer : null
  const manufacturerPreference = explicitManufacturer
    ? normalizeNewBalloonManufacturerPreference(explicitManufacturer)
    : inferNewBalloonManufacturerPreference(demandContext.requested_equipment)
  const selectedManufacturer = getNewBalloonManufacturer(manufacturerPreference)

  return (
    <div className="bg-secondary/40">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildNewBalloonServiceJsonLd(siteUrl)) }}
      />
      <section className="border-b bg-background">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8 lg:py-16">
          <div className="flex flex-col justify-center">
            <Link href="/catalog" className="mb-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80">
              Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
            <h1 className="max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              Get an approximate new-balloon budget.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
              AeroTrade does not only sell used equipment. Even when no current listing is suitable, we can sell you a factory-new Pasha or Schroeder balloon and prepare an indicative budget for your configuration.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Link href="/new-balloon/pasha" className="border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-primary/5">
                <Factory className="mb-3 h-5 w-5 text-primary" />
                <p className="text-sm font-bold">New Pasha balloon</p>
                <p className="mt-1 text-xs text-muted-foreground">See the Pasha request path and prepare a first budget.</p>
              </Link>
              <Link href="/new-balloon/schroeder" className="border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-primary/5">
                <Factory className="mb-3 h-5 w-5 text-primary" />
                <p className="text-sm font-bold">New Schroeder balloon</p>
                <p className="mt-1 text-xs text-muted-foreground">See the Schroeder request path and prepare a first budget.</p>
              </Link>
              <div className="border bg-card p-4 sm:col-span-2">
                <Calculator className="mb-3 h-5 w-5 text-primary" />
                <p className="text-sm font-bold">Indicative budget before commitment</p>
                <p className="mt-1 text-xs text-muted-foreground">We first clarify size, intended use and equipment. The initial figure is guidance, not a binding factory quotation.</p>
              </div>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">Prefer a direct conversation? <a className="font-semibold text-primary underline" href={`mailto:${supportEmail}?subject=New%20balloon%20enquiry`}>Contact AeroTrade</a>.</p>
          </div>

          <div className="border bg-card p-6 shadow-sm sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Ask for an approximate price</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                You do not need a finished specification. Tell us what you know and we can recommend Pasha or Schroeder, outline a suitable configuration and prepare a first price direction.
              </p>
            </div>

            {success && (
              <div className="mb-6 border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-700">
                Request received. We will review it and come back with next steps.
              </div>
            )}

            <NewBalloonQuoteForm
              sourceContext={sourceContext}
              demandContext={demandContext}
              defaultEquipmentType={defaultEquipmentType}
              manufacturerPreference={manufacturerPreference}
              selectedManufacturerName={selectedManufacturer?.shortName || null}
              turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''}
              initialError={error}
            />
          </div>
        </div>
      </section>
    </div>
  )
}

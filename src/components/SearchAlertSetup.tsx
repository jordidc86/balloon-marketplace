import { saveCatalogSearch, previewSearchAlert } from '@/app/dashboard/searches/actions'
import { catalogCategories } from '@/utils/catalog-categories.mjs'
import { catalogManufacturers } from '@/utils/catalog-manufacturers.mjs'

type Draft = { query:string; category:string; country:string; manufacturer:string }

export default function SearchAlertSetup({draft,isPremium,atLimit}:{draft:Draft;isPremium:boolean;atLimit:boolean}) {
  const scope = draft.category ? `category:${draft.category}` : draft.manufacturer ? `manufacturer:${draft.manufacturer}` : ''
  return <section id="create-search" className="mt-7 scroll-mt-6 rounded-2xl border border-orange-200 bg-orange-50/60 p-5 sm:p-6">
    <h2 className="text-xl font-bold">What are you looking for?</h2>
    <p className="mt-2 text-sm text-muted-foreground">Tell us once. We will email new matches from AeroTrade and the specialist marketplaces we review, at most once a day per search.</p>
    {atLimit?<p className="mt-4 font-medium">You have five saved searches. Remove one below before adding another.</p>:<form action={isPremium?saveCatalogSearch:previewSearchAlert} className="mt-5 space-y-4">
      <div><label htmlFor="alert-query" className="text-sm font-semibold">Model or keywords</label><input id="alert-query" name="query" maxLength={100} defaultValue={draft.query} placeholder="For example: N77 or MK21" className="mt-1 min-h-11 w-full rounded-lg border bg-background px-3 py-2"/><p className="mt-1 text-xs text-muted-foreground">You can also leave keywords empty and choose a category, manufacturer or country.</p></div>
      <div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="alert-scope" className="text-sm font-semibold">Equipment or manufacturer</label><select id="alert-scope" name="scope" defaultValue={scope} className="mt-1 min-h-11 w-full rounded-lg border bg-background px-3 py-2"><option value="">All equipment</option><optgroup label="Equipment">{catalogCategories.map(item=><option key={item.slug} value={`category:${item.slug}`}>{item.label}</option>)}</optgroup><optgroup label="Manufacturer">{catalogManufacturers.map(item=><option key={item.slug} value={`manufacturer:${item.slug}`}>{item.name}</option>)}</optgroup></select></div>
      <div><label htmlFor="alert-country" className="text-sm font-semibold">Country (optional)</label><input id="alert-country" name="country" maxLength={100} defaultValue={draft.country} placeholder="For example: Spain" className="mt-1 min-h-11 w-full rounded-lg border bg-background px-3 py-2"/></div></div>
      {isPremium?<label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" name="alerts_consent" value="yes" required/><span>Email me new matches for this search. I can pause or remove it at any time.</span></label>:<p className="text-sm">Included in AeroTrade Premium for <strong>€9.99/year</strong>. Your search will be kept through checkout; you choose whether to activate its emails afterwards.</p>}
      <button className="min-h-11 w-full rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground sm:w-auto">{isPremium?'Save search & get alerts':'Continue with Premium · €9.99/year'}</button>
      <p className="text-xs text-muted-foreground">Up to five searches. Existing results are not emailed. If there are no new matches, there is no search email.</p>
    </form>}
  </section>
}

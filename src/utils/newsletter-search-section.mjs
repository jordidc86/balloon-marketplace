import { buildNewsletterCatalogUrl } from './newsletter-links.mjs'

// Render on every edition, not just the original launch date. No recipient data.
export function renderNewsletterSearchSection({ baseUrl, periodKey }) {
  const url = buildNewsletterCatalogUrl({ baseUrl, periodKey })
    .replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return `
    <div style="margin-top:32px;padding:24px;border-radius:12px;background-color:#fff7ed;border:1px solid #fed7aa;">
      <h2 style="margin:0 0 12px;color:#9a3412;font-size:24px;">More balloons. One search.</h2>
      <p style="color:#334155;font-size:16px;line-height:1.6;">AeroTrade brings together listings from our marketplace and other specialist second-hand balloon websites. Search by manufacturer, model or equipment, then open the original advert for full details.</p>
      <a href="${url}" style="display:inline-block;background-color:#c45b17;color:white;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:bold;">Explore the search &rarr;</a>
    </div>`
}

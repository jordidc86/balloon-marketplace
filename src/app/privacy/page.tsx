import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy | AeroTrade Marketplace',
}

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 sm:py-24">
      <h1 className="text-4xl font-extrabold tracking-tight mb-8">Privacy Policy</h1>
      
      <div className="prose prose-slate dark:prose-invert lg:prose-lg max-w-none">
        <p><strong>Last Updated:</strong> 31 August 2026</p>
        
        <h2>1. Information We Collect</h2>
        <p>When you register for an AeroTrade account, we collect your name, email address, and optionally your phone number. Registration alone does not subscribe you to the bi-weekly marketplace newsletter. That optional marketing update is sent only after an explicit choice, its current consent state and timestamps are retained as evidence, and every message includes a signed stop link. You can also change the same preference from your dashboard; stopping the newsletter does not close your account or operational alerts requested separately. When you submit an enquiry, record wanted equipment, watch a specific listing or request help preparing a sale, we store the contact details, requirements, consent choices, relevant listing or equipment category, delivery evidence and commercial status. A listing watch remains inactive until you confirm it by email; it records its confirmation, current state and notification evidence and includes a signed unsubscribe action. It is used only for material changes to that listing and not for general marketing. A seller may receive a transactional request to review whether active adverts are still available. Its private 14-day link is bound to that seller, email and exact evidence cycle, is not indexed, and only records dated per-advert availability after the seller reviews the list, checks an explicit declaration and submits the form; opening the email or page changes nothing. An assisted seller may also provide the public URL of an advert on another website so AeroTrade can review the information manually; AeroTrade does not automatically copy or publish that external content. If a buyer adds a non-binding price indication, or either party accepts negotiation, counters or declines through AeroTrade, we retain the amount, response, relationship to the preceding response and email-delivery status as private commercial evidence. A buyer response link is signed for that buyer, enquiry and seller response, expires after 30 days and accepts one response to that seller update. A separate signed status link can display that buyer&apos;s private enquiry and negotiation history for up to 90 days without requiring an account; it is bound to the enquiry and buyer email and is not indexed. These records do not reserve equipment, execute payment or create a sale contract. Assisted-sale requests remain private and do not create or publish a listing. When you subscribe to annual AeroTrade Premium or pay once for Seller Launch Promotion, your payment information is processed by Stripe; we do not store your card details on our servers. We retain a private checkout-status record so an interrupted checkout can be resumed without creating another account; it contains no card data or checkout URL.</p>
        <p>A visitor without an account can request the same optional marketplace newsletter from the public website. AeroTrade stores the normalized email privately and a one-way HMAC request key for rate limiting, but no raw IP address or browser identifier. We may also retain the closed website entry point, bounded campaign labels, external referrer host and a daily server-HMAC journey key so aggregate acquisition can be compared with later marketplace activity; no full referrer URL or raw visitor identifier is stored. The request remains inactive until the email provider accepts the confirmation message and the visitor explicitly confirms on the private page; merely opening the email or page does nothing. We retain the request, confirmation and unsubscribe timestamps as consent evidence, deduplicate the address against account subscribers, and include an immediate signed stop link in every newsletter.</p>
        <p>To understand whether marketplace demand leads to a seller contact, a wanted-equipment request or a new-balloon quotation, AeroTrade may retain the external referring host, bounded campaign labels and a daily server-generated pseudonymous journey key. The key is created with a one-way HMAC and does not contain or retain the browser identifier, a user identifier, an IP address, a full referring URL or browsing text. Administrator and listing-owner activity is excluded from buyer conversion measurements.</p>
        <p>If a seller requests an AeroTrade listing verification, the platform stores the review state, the closed category of identity and supporting evidence reviewed, the decision reason where applicable, and audit timestamps and actors. The seller receives a transactional, reply-enabled checklist for handing the necessary evidence directly to the AeroTrade administrator. This workflow does not upload or retain copies of identity documents, aircraft records, document numbers or evidence links in the marketplace database. Original evidence is reviewed outside the platform until a separate, approved retention process exists.</p>
        
        <h2>Website measurement</h2>
        <p>We measure visits to public pages and the source of those visits to understand which pages help people find equipment and contact sellers. This uses our existing browser identifier and a private identifier that changes daily on the server. The traffic dataset stores only the public page path, a referring hostname or campaign label, and a time. It does not store IP addresses, full referring URLs, search terms, passwords or contact details. Private account pages and signed-in administrators are excluded. This measurement honours browser Do Not Track and Global Privacy Control signals. Reports cover the last 30 days; older traffic records are removed when subsequent traffic is recorded. Blocking browser storage or measurement may reduce coverage. We link daily visit identifiers to stored enquiries and requests to report aggregate conversion.</p>
        <h2>2. How We Use Your Information</h2>
        <ul>
          <li>To provide and maintain the Platform.</li>
          <li>To facilitate communication between buyers and sellers via the "Secure Contact Info Reveal" feature.</li>
          <li>To deliver, recover and track buyer enquiries so they are not lost and their commercial outcome can be measured.</li>
          <li>To send the optional marketplace newsletter only after a public visitor or account holder completes the applicable explicit confirmation flow, and to suppress it immediately after a valid stop request.</li>
          <li>To compare consented wanted-equipment requests with current or future supply and, only when requested, email you about potentially suitable equipment.</li>
          <li>To confirm and operate a listing-specific watch you requested, sending one operational alert when its price, availability, condition or location materially changes.</li>
          <li>To measure account-linked seller onboarding stages, such as opening or starting the listing form, submitting a listing, opening or resuming checkout, and publication. A closed entry-point label may distinguish navigation, seller search content, the dashboard or assisted conversion; it stores no page URL or campaign free text. This private operational record does not store passwords, card data, IP addresses or draft form text.</li>
          <li>To help a consenting owner prepare a normal marketplace listing when photos, documents, description or price are not yet ready.</li>
          <li>To review seller identity or supporting listing evidence when a seller requests an AeroTrade document-checked badge.</li>
          <li>To send Premium new-listing alerts according to your account preference. When you explicitly save a catalogue search, we store its filters and previously seen advert identifiers to send new-match emails at most daily per search. Search queries are not forwarded to external marketplaces. Each search alert has its own stop link; stopping it does not change your newsletter preference.</li>
          <li>To send you important account-change messages.</li>
        </ul>
        
        <h2>3. Information Sharing and Disclosure</h2>
        <p>AeroTrade does not sell or rent your personal information to third parties. We only share information in the following circumstances:</p>
        <ul>
          <li><strong>To Buyers:</strong> If you are a seller, your contact information is shared with users who choose to reveal it on public listings, and with AeroTrade Premium members during an active 48-hour early-access window, strictly for the purpose of facilitating the sale.</li>
          <li><strong>To Sellers:</strong> If you send a tracked enquiry, the contact details and message you provide are shared with the seller of that listing.</li>
          <li><strong>Wanted equipment:</strong> A wanted request is private by default. AeroTrade may use it to identify relevant supply; it is not published as a public listing.</li>
          <li><strong>Listing watches:</strong> A watch and its email address remain private. Sellers can see only the aggregate number of confirmed watchers for their own listings.</li>
          <li><strong>Spam protection:</strong> The new-balloon quotation form uses Cloudflare Turnstile to check for automated submissions. Cloudflare processes browser and connection signals for this security check. The form details are not included in our verification request to Cloudflare.</li>
          <li><strong>Service Providers:</strong> We use third-party tools (like Stripe for payments and Resend for emails) which have access to limited data strictly to perform their functions.</li>
        </ul>
        
        <h2>4. Data Security</h2>
        <p>Connections to the Platform are encrypted and private operational tables use access controls, including Row Level Security. No internet service can guarantee absolute security.</p>

        <h2>5. Retention and Your Rights</h2>
        <p>We retain marketplace records for as long as reasonably necessary to operate the service, resolve disputes, prevent fraud and maintain commercial evidence. You may contact AeroTrade to request access, correction or deletion where applicable. Some audit and transaction evidence may need to be retained for legal or security reasons.</p>
      </div>
    </div>
  )
}

'use client'

import Script from 'next/script'
import { useCallback, useEffect, useRef, useState } from 'react'

type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global { interface Window { turnstile?: TurnstileApi } }

export default function QuoteTurnstile({ siteKey, onVerified }: { siteKey: string; onVerified: (ready: boolean) => void }) {
  const container = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const [message, setMessage] = useState('Checking your browser…')
  const [failed, setFailed] = useState(false)

  const render = useCallback(() => {
    if (!container.current || !window.turnstile || widget.current !== null) return
    widget.current = window.turnstile.render(container.current, {
      sitekey: siteKey,
      action: 'quote_request',
      size: container.current.clientWidth < 300 ? 'compact' : 'flexible',
      theme: 'auto',
      'refresh-expired': 'auto',
      callback: () => { onVerified(true); setFailed(false); setMessage('Security check complete.') },
      'expired-callback': () => { onVerified(false); setMessage('Refreshing the security check…') },
      'timeout-callback': () => { onVerified(false); setFailed(true); setMessage('The security check timed out. Please try again; your details are still here.') },
      'error-callback': () => { onVerified(false); setFailed(true); setMessage('The security check could not finish. Please try again; your details are still here.'); return true },
    })
  }, [siteKey, onVerified])

  useEffect(() => {
    // Also initialize when navigating back or remounting an errored form after
    // next/script has already loaded, including React's development replay.
    render()
    return () => {
      if (widget.current !== null) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [render])

  function retry() {
    onVerified(false)
    setFailed(false)
    setMessage('Checking your browser…')
    if (widget.current !== null) window.turnstile?.reset(widget.current)
  }

  if (!siteKey) return <p role="alert" className="text-sm text-destructive">This form is temporarily unavailable. Please use the Contact AeroTrade link above.</p>

  return <div className="space-y-2">
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} onError={() => { onVerified(false); setFailed(false); setMessage('The security check could not load. Check your connection or use Contact AeroTrade above; your details have not been sent.') }} />
    <div ref={container} className="min-h-[65px] w-full" />
    <p role="status" aria-live="polite" className="text-xs text-muted-foreground">{message}</p>
    {failed && <button type="button" className="min-h-11 text-sm font-semibold text-primary underline" onClick={retry}>Retry security check</button>}
  </div>
}

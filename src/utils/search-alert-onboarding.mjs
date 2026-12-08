import { normalizeSavedSearch } from './saved-searches.mjs'

export function searchAlertDraft(input = {}) {
  const search = {
    query: typeof input.q === 'string' ? input.q : typeof input.query === 'string' ? input.query : '',
    category: typeof input.category === 'string' ? input.category : '',
    country: typeof input.country === 'string' ? input.country : '',
    manufacturer: typeof input.manufacturer === 'string' ? input.manufacturer : '',
  }
  return Object.values(search).some(Boolean) ? normalizeSavedSearch(search) : search
}

export function searchAlertSetupPath(input = {}) {
  const search = searchAlertDraft(input)
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value) params.set(key === 'query' ? 'q' : key, value)
  }
  return '/dashboard/searches' + (params.size ? '?' + params : '')
}

// Checkout can return only to the alert setup page, with validated equipment filters.
// No arbitrary paths, origins, extra parameters or credentials survive this boundary.
export function searchAlertReturnPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n#]/.test(value)) return '/dashboard/searches'
  try {
    const url = new URL(value, 'https://aerotrade.app')
    if (url.pathname !== '/dashboard/searches') return '/dashboard/searches'
    return searchAlertSetupPath(Object.fromEntries(url.searchParams))
  } catch {
    return '/dashboard/searches'
  }
}

export function searchAlertPricingPath(input = {}) {
  return '/pricing?returnTo=' + encodeURIComponent(searchAlertSetupPath(input))
}

export function searchAlertFormDraft(form) {
  const scope = String(form.get('scope') || '')
  const [type, value] = scope.split(':')
  if (scope && (!['category', 'manufacturer'].includes(type) || !value || scope !== `${type}:${value}`)) throw new Error('Invalid search filters')
  return normalizeSavedSearch({
    query: form.get('query'), country: form.get('country'),
    category: scope ? (type === 'category' ? value : '') : form.get('category'),
    manufacturer: scope ? (type === 'manufacturer' ? value : '') : form.get('manufacturer'),
  })
}

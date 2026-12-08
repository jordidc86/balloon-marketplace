import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { load } from 'cheerio'
import { renderNewsletterSearchSection } from '../src/utils/newsletter-search-section.mjs'

test('search explanation and correctly attributed link survive subsequent newsletter editions', () => {
  for (const periodKey of ['2026-11-16', '2026-12-01', '2026-12-16', '2027-01-01']) {
    const $ = load(renderNewsletterSearchSection({ baseUrl: 'https://aerotrade.app', periodKey }))
    assert.match($('h2').text(), /More balloons. One search/)
    assert.match($('p').text(), /other specialist second-hand balloon websites/)
    assert.doesNotMatch($('p').text(), /all (?:of )?(?:the )?internet|eight|nine/i)
    const link = new URL($('a').attr('href'))
    assert.equal(link.pathname, '/catalog')
    assert.equal(link.searchParams.get('utm_campaign'), `biweekly_marketplace_${periodKey}`)
    assert.equal(link.searchParams.get('utm_source'), 'newsletter')
  }
  const route = fs.readFileSync(new URL('../src/app/api/cron/newsletter/route.ts', import.meta.url), 'utf8')
  assert.match(route, /renderNewsletterSearchSection\(\{ baseUrl: siteUrl, periodKey \}\)/)
  assert.doesNotMatch(route, /periodKey === '2026-11-16'/)
  const render = route.indexOf('const htmlBody = generateNewsletterHtml')
  const preview = route.indexOf('contentPreview:')
  const dispatch = route.indexOf('await markNewsletterProviderDispatchStarted')
  assert.ok(render > 0 && render < preview && preview < dispatch)
})

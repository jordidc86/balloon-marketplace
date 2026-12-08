import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { extractConstraintVocabulary } from '../scripts/lib/release-backward-compatibility.mjs'
import { listingCommercialIntentStages, normalizeListingCommercialIntentStage } from '../src/utils/listing-commercial-intent.mjs'

test('buyer listing intent uses one closed non-PII stage vocabulary', () => {
  assert.deepEqual(listingCommercialIntentStages, [
    'ENQUIRY_CTA_CLICKED',
    'ENQUIRY_FORM_VIEWED',
    'ENQUIRY_FORM_STARTED',
  ])
  assert.equal(normalizeListingCommercialIntentStage(' enquiry_form_started '), 'ENQUIRY_FORM_STARTED')
  assert.equal(normalizeListingCommercialIntentStage('CONTACT_REVEAL'), null)
  assert.equal(normalizeListingCommercialIntentStage('buyer@example.com'), null)
})

test('database vocabulary accepts every buyer intent and existing event, with no free-form event types', () => {
  const sql = fs.readFileSync(new URL('../supabase/migrations/20261208080000_listing_intent_event_vocabulary.sql', import.meta.url), 'utf8')
  const accepted = extractConstraintVocabulary(sql, 'listing_events_event_type_check', 'event_type')
  assert.deepEqual(accepted.toSorted(), ['VIEW', 'CONTACT_REVEAL', 'SOLD_VIEW', ...listingCommercialIntentStages].toSorted())
  assert.match(sql, /validate constraint listing_events_event_type_check/)
  assert.doesNotMatch(sql, /drop table|delete from|disable row level security/i)
})

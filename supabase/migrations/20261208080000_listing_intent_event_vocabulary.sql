-- Expand the original private event vocabulary to match the deployed buyer UI.
-- Preserve every historical event, deduplication index, grant and RLS policy.
alter table public.listing_events
  drop constraint if exists listing_events_event_type_check;

alter table public.listing_events
  add constraint listing_events_event_type_check check (event_type in (
    'VIEW', 'CONTACT_REVEAL', 'SOLD_VIEW',
    'ENQUIRY_CTA_CLICKED', 'ENQUIRY_FORM_VIEWED', 'ENQUIRY_FORM_STARTED'
  )) not valid;

alter table public.listing_events
  validate constraint listing_events_event_type_check;

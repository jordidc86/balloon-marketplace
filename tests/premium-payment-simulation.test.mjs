import test from 'node:test'
import assert from 'node:assert/strict'
import {premiumPaymentFixture,buyerId} from './helpers/premium-payment-fixture.mjs'

async function paidFixture(){const f=premiumPaymentFixture();await f.start();const session={...f.session(),status:'complete',payment_status:'paid'};return {f,session,event:f.event('checkout.session.completed',session)}}

test('Premium annual checkout -> signed paid event -> account activation and durable completion',async()=>{
  const {f,session,event}=await paidFixture()
  assert.equal(session.amount_total,999);assert.equal(session.currency,'eur');assert.equal(session.mode,'subscription')
  assert.equal(session.configuration.line_items[0].price_data.recurring.interval,'year')
  assert.equal(session.metadata.user_id,buyerId);assert.equal(f.buyer.is_premium,false)
  assert.match(session.success_url,/q=MK21&category=burners&country=Spain&premium_payment=processing/)
  assert.equal((await f.deliver(event)).status,200)
  assert.equal(f.buyer.is_premium,true);assert.equal(f.buyer.premium_source,'stripe');assert.equal(f.buyer.stripe_subscription_id,'sub_fixture')
  assert.equal(f.state.tables.premium_checkout_intents[0].status,'COMPLETED')
  assert.equal(f.state.tables.stripe_webhook_events[0].status,'processed')
  assert.equal(f.state.tables.users[1].is_premium,false)
  assert.equal(f.state.emails.length,0)
})

test('retrying checkout preserves one Stripe session and one local payment intent',async()=>{
  const f=premiumPaymentFixture();await f.start();await f.start()
  assert.equal(f.state.stripeCalls.create,1);assert.equal(f.state.tables.premium_checkout_intents.length,1)
})

test('duplicate signed webhook is acknowledged without a second activation or notification',async()=>{
  const {f,event}=await paidFixture();await f.deliver(event);const writes=f.state.writes.length,retrieves=f.state.stripeCalls.retrieveSubscription
  const repeated=await f.deliver(event)
  assert.equal(repeated.status,200);assert.equal((await repeated.json()).duplicate,true)
  assert.equal(f.state.writes.length,writes);assert.equal(f.state.stripeCalls.retrieveSubscription,retrieves)
  assert.equal(f.state.tables.premium_checkout_intents.length,1);assert.equal(f.state.emails.length,0)
})

test('concurrent deliveries claim one event; a retry after completion is safely acknowledged',async()=>{
  const {f,event}=await paidFixture()
  const responses=await Promise.all([f.deliver(event),f.deliver(event)])
  assert.ok(responses.some(response=>response.status===200))
  assert.ok(responses.every(response=>[200,500].includes(response.status)))
  assert.equal(f.state.writes.filter(write=>write.table==='users'&&write.op==='update').length,1)
  assert.equal(f.state.tables.stripe_webhook_events.length,1)
  const retry=await f.deliver(event)
  assert.equal(retry.status,200);assert.equal((await retry.json()).duplicate,true)
})

test('different event IDs for the same completed session retain one entitlement and payment intent',async()=>{
  const {f,event,session}=await paidFixture();await f.deliver(event)
  assert.equal((await f.deliver(f.event('checkout.session.completed',session,'evt_fixture_second'))).status,200)
  assert.equal(f.state.tables.premium_checkout_intents.length,1);assert.equal(f.buyer.stripe_subscription_id,'sub_fixture')
})

test('unpaid, incomplete and expired checkout do not activate Premium',async()=>{
  for(const kind of ['unpaid','incomplete','expired']){
    const f=premiumPaymentFixture();await f.start();const session=f.session()
    if(kind==='incomplete'){session.payment_status='paid';f.state.subscriptions.get('sub_fixture').status='incomplete'}
    const event=f.event(kind==='expired'?'checkout.session.expired':'checkout.session.completed',session)
    assert.equal((await f.deliver(event)).status,200);assert.equal(f.buyer.is_premium,false)
    assert.equal(f.state.tables.premium_checkout_intents[0].status,kind==='expired'?'EXPIRED':'STARTED')
  }
})

test('missing, tampered and expired signatures are rejected before any account or ledger write',async()=>{
  for(const options of [{omitSignature:true},{tamper:true},{timestamp:Math.floor(Date.now()/1000)-1000}]){
    const {f,event}=await paidFixture();const writes=f.state.writes.length
    assert.equal((await f.deliver(event,options)).status,400)
    assert.equal(f.state.writes.length,writes);assert.equal(f.buyer.is_premium,false)
  }
})

test('temporary activation failure returns a retryable error and is repaired once',async()=>{
  const {f,event}=await paidFixture();f.failOnce('users','update')
  assert.equal((await f.deliver(event)).status,500);assert.equal(f.buyer.is_premium,false)
  assert.equal(f.state.tables.stripe_webhook_events[0].status,'failed')
  assert.equal((await f.deliver(event)).status,200);assert.equal(f.buyer.is_premium,true)
  assert.equal(f.state.tables.stripe_webhook_events[0].attempts,2);assert.equal(f.state.tables.premium_checkout_intents[0].status,'COMPLETED')
})

test('partial completion receipt failure is not acknowledged as success and retry reconciles it',async()=>{
  const {f,event}=await paidFixture();f.failOnce('premium_checkout_intents','update')
  assert.equal((await f.deliver(event)).status,500)
  assert.equal(f.state.tables.stripe_webhook_events[0].status,'failed');assert.equal(f.state.tables.premium_checkout_intents[0].status,'STARTED')
  assert.equal((await f.deliver(event)).status,200)
  assert.equal(f.buyer.is_premium,true);assert.equal(f.state.tables.premium_checkout_intents[0].status,'COMPLETED')
})

test('checkout persistence failure expires the unattached Stripe session',async()=>{
  const f=premiumPaymentFixture();f.failOnce('premium_checkout_intents','insert')
  await assert.rejects(()=>f.start(),/not durably recorded/)
  assert.equal(f.state.stripeCalls.expire,1);assert.equal(f.session().status,'expired')
  assert.equal(f.buyer.is_premium,false);assert.equal(f.state.tables.premium_checkout_intents.length,0)
})

test('Stripe checkout failure creates neither a local intent nor Premium access',async()=>{
  const f=premiumPaymentFixture();f.state.rejectCheckout=true
  await assert.rejects(()=>f.start(),/Stripe checkout failure/)
  assert.equal(f.state.tables.premium_checkout_intents.length,0);assert.equal(f.buyer.is_premium,false)
})

test('cancel at period end keeps access while active; actual cancellation removes access',async()=>{
  const {f,event}=await paidFixture();await f.deliver(event)
  const sub=f.state.subscriptions.get('sub_fixture');sub.cancel_at_period_end=true
  assert.equal((await f.deliver(f.event('customer.subscription.updated',sub,'evt_fixture_cancel_pending'))).status,200)
  assert.equal(f.buyer.is_premium,true)
  sub.status='canceled'
  assert.equal((await f.deliver(f.event('customer.subscription.deleted',sub,'evt_fixture_canceled'))).status,200)
  assert.equal(f.buyer.is_premium,false);assert.equal(f.buyer.premium_source,null)
})

test('failed invoice follows current Stripe subscription status and recovery restores access',async()=>{
  const {f,event}=await paidFixture();await f.deliver(event)
  const invoice={id:'in_fixture',parent:{subscription_details:{subscription:'sub_fixture'}}}
  f.state.subscriptions.get('sub_fixture').status='past_due'
  assert.equal((await f.deliver(f.event('invoice.payment_failed',invoice,'evt_fixture_payment_failed'))).status,200)
  assert.equal(f.buyer.is_premium,false)
  const recovered=f.state.subscriptions.get('sub_fixture');recovered.status='active'
  assert.equal((await f.deliver(f.event('customer.subscription.updated',recovered,'evt_fixture_recovered'))).status,200)
  assert.equal(f.buyer.is_premium,true)
})

test('payment notice and receipt are idempotent by charge even across separate Stripe event IDs',async()=>{
  const {f}=await paidFixture()
  const charge={id:'ch_fixture',paid:true,status:'succeeded',amount:999,currency:'eur',created:Math.floor(Date.now()/1000),payment_intent:null,metadata:{type:'premium_subscription',user_id:buyerId},billing_details:{email:'buyer@example.invalid'},description:'AeroTrade Premium yearly'}
  for(const id of ['evt_fixture_charge1','evt_fixture_charge2'])assert.equal((await f.deliver(f.event('charge.succeeded',charge,id))).status,200)
  assert.equal(f.state.emails.length,1);assert.match(f.state.emails[0].subject,/9,99/)
  assert.equal(f.state.tables.payment_notification_receipts.length,1)
  assert.equal(f.state.tables.payment_notification_receipts[0].amount_minor,999)
})

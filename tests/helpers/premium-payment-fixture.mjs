import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import Stripe from 'stripe'
import {NextResponse} from 'next/server.js'
import * as config from '../../src/utils/premium-checkout-config.mjs'
import * as onboarding from '../../src/utils/search-alert-onboarding.mjs'
import * as payment from '../../src/utils/payment-notification.mjs'

export const buyerId='40000000-0000-4000-8000-000000000001'
const otherId='40000000-0000-4000-8000-000000000002'
const secret='whsec_local_simulation_only_not_a_credential'
const signatures=new Stripe('sk_test_local_simulation_only',{httpClient:Stripe.createFetchHttpClient(async()=>{throw new Error('External requests are forbidden in this rehearsal')})}).webhooks
const cache=new Map()

// Run the actual application modules. Only network, authentication and storage
// boundaries are replaced; the checkout/fulfilment logic is never reimplemented.
function moduleCode(path) {
  if(!cache.has(path)) cache.set(path,ts.transpileModule(readFileSync(new URL('../../'+path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)
  return cache.get(path)
}

export function premiumPaymentFixture() {
  const state={
    tables:{users:[{id:buyerId,email:'buyer@example.invalid',is_premium:false,premium_source:null,stripe_customer_id:null,stripe_subscription_id:null},{id:otherId,email:'other@example.invalid',is_premium:false}],premium_checkout_intents:[],stripe_webhook_events:[],payment_notification_receipts:[]},
    subscriptions:new Map(),sessions:new Map(),sessionKeys:new Map(),writes:[],failures:[],emails:[],emailKeys:new Map(),logs:[],stripeCalls:{create:0,expire:0,retrieveSubscription:0},rejectCheckout:false,
  }
  function from(table) {
    assert.ok(Object.hasOwn(state.tables,table),'Unexpected data access: '+table)
    let op='select',values,filters=[],shape='many',limit=Infinity,promise
    const query={
      select(){return query},insert(v){op='insert';values=v;return query},update(v){op='update';values=v;return query},
      eq(k,v){filters.push(row=>row[k]===v);return query},neq(k,v){filters.push(row=>row[k]!==v);return query},in(k,v){filters.push(row=>v.includes(row[k]));return query},ilike(k,v){filters.push(row=>String(row[k]).toLowerCase()===v.toLowerCase());return query},limit(n){limit=n;return query},
      single(){shape='one';return execute()},maybeSingle(){shape='maybe';return execute()},then(resolve,reject){return execute().then(resolve,reject)},
    }
    function execute() {
      if(promise)return promise
      promise=Promise.resolve().then(()=>{
        const failure=state.failures.find(x=>x.table===table&&x.op===op&&x.remaining>0)
        if(failure){failure.remaining--;return {data:null,error:{code:'simulated',message:'Simulated storage outage'}}}
        let rows=state.tables[table].filter(row=>filters.every(fn=>fn(row))).slice(0,limit)
        if(op==='insert') {
          const unique={users:'id',premium_checkout_intents:'stripe_session_id',stripe_webhook_events:'event_id',payment_notification_receipts:'charge_id'}[table]
          const proposed=Array.isArray(values)?values:[values]
          if(proposed.some(row=>state.tables[table].some(old=>old[unique]===row[unique])))return {data:null,error:{code:'23505',message:'Duplicate fixture row'}}
          rows=proposed.map(row=>({id:'fixture-row-'+(state.writes.length+1),updated_at:new Date().toISOString(),...structuredClone(row)}))
          state.tables[table].push(...rows)
        }
        if(op==='update')for(const row of rows)Object.assign(row,structuredClone(values),{updated_at:values.updated_at||new Date().toISOString()})
        if(op!=='select')state.writes.push({table,op,count:rows.length})
        if(shape==='one'&&rows.length!==1)return {data:null,error:{code:'PGRST116',message:'Expected exactly one fixture row'}}
        return {data:structuredClone(shape==='many'?rows:rows[0]||null),error:null}
      })
      return promise
    }
    return query
  }
  const db={from}
  const stripe={
    webhooks:signatures,
    checkout:{sessions:{async create(params,{idempotencyKey}){
      if(state.rejectCheckout)throw new Error('Simulated Stripe checkout failure')
      if(state.sessionKeys.has(idempotencyKey))return structuredClone(state.sessions.get(state.sessionKeys.get(idempotencyKey)))
      state.stripeCalls.create++
      const session={id:'cs_test_fixture'+state.stripeCalls.create,status:'open',payment_status:'unpaid',customer:'cus_fixture',subscription:'sub_fixture',url:'https://checkout.stripe.test/local-simulation',mode:params.mode,metadata:structuredClone(params.metadata),customer_email:params.customer_email,amount_total:params.line_items[0].price_data.unit_amount,currency:params.line_items[0].price_data.currency,success_url:params.success_url,cancel_url:params.cancel_url,configuration:structuredClone(params)}
      state.sessions.set(session.id,session);state.sessionKeys.set(idempotencyKey,session.id)
      state.subscriptions.set('sub_fixture',{id:'sub_fixture',status:'active',customer:'cus_fixture',metadata:structuredClone(params.subscription_data.metadata)})
      return structuredClone(session)
    },async expire(id){state.stripeCalls.expire++;const session=state.sessions.get(id);session.status='expired';return structuredClone(session)}}},
    subscriptions:{async retrieve(id){state.stripeCalls.retrieveSubscription++;assert.ok(state.subscriptions.has(id),'Unknown fixture subscription');return structuredClone(state.subscriptions.get(id))}},
  }
  async function sendEmail(to,subject,html,options={}) {
    assert.ok(to.endsWith('@example.invalid'),'Simulation attempted a real recipient')
    if(options.idempotencyKey&&state.emailKeys.has(options.idempotencyKey))return {success:true,resendId:state.emailKeys.get(options.idempotencyKey)}
    const id='fixture-email-'+(state.emails.length+1);state.emails.push({to,subject,html,key:options.idempotencyKey});if(options.idempotencyKey)state.emailKeys.set(options.idempotencyKey,id);return {success:true,resendId:id}
  }
  const mocks={
    'next/server':{NextResponse},'@/utils/stripe':{stripe},'@supabase/supabase-js':{createClient:()=>db},
    '@/utils/html':{escapeHtml:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')},
    '@/utils/premium-alerts':{sendPremiumListingAlert(){throw new Error('Buyer subscription must not publish seller listings')}},
    '@/utils/payment-notification.mjs':payment,'@/utils/seller-funnel-server':{persistSellerFunnelEvent(){throw new Error('Buyer subscription must not mutate seller funnel')}},
    '@/utils/listing-plans':{getStoredListingPlan(){throw new Error('Buyer subscription must not change seller plan')}},
    '@/utils/resend':{sendEmail},'@/utils/premium-checkout-config.mjs':config,'@/utils/search-alert-onboarding.mjs':onboarding,
    '@/utils/supabase/server':{createAdminClient:async()=>db,createClient:async()=>({from,auth:{getUser:async()=>({data:{user:{id:buyerId,email:'buyer@example.invalid'}}})}})},
    'next/navigation':{redirect(path){throw Object.assign(new Error('redirect'),{path})}},
    '@/utils/navigation.mjs':{getApplicationOrigin:()=> 'https://aerotrade.app'},'@/utils/site':{siteUrl:'https://aerotrade.app'},'next/headers':{headers:async()=>({get:()=>null})},
  }
  const modules=new Map()
  function load(path) {
    if(modules.has(path))return modules.get(path)
    const exports={};modules.set(path,exports)
    vm.runInNewContext(moduleCode(path),{exports,require(name){assert.ok(mocks[name],'Unmocked network/module boundary: '+name);return mocks[name]},process:{env:{STRIPE_WEBHOOK_SECRET:secret,NEXT_PUBLIC_SUPABASE_URL:'https://not-a-real-project.example.invalid',SUPABASE_SERVICE_ROLE_KEY:'local-fixture-not-a-key',ADMIN_EMAIL:'admin@example.invalid'}},console:Object.fromEntries(['log','warn','error'].map(level=>[level,(...args)=>state.logs.push({level,text:args.map(String).join(' ')})])),Date,Request,Response,FormData,Error,URL,encodeURIComponent},{filename:path})
    return exports
  }
  const checkout=load('src/utils/premium-checkout.ts');mocks['@/utils/premium-checkout']=checkout
  const pricing=load('src/app/pricing/actions.ts'),webhook=load('src/app/api/webhooks/stripe/route.ts')
  return {
    state,checkout,pricing,webhook,
    get buyer(){return state.tables.users.find(row=>row.id===buyerId)},
    async start(){const form=new FormData();form.set('returnTo','/dashboard/searches?q=MK21&category=burners&country=Spain');try{await pricing.createPremiumCheckout(form);assert.fail('Expected checkout redirect')}catch(error){if(error.message!=='redirect')throw error;return error.path}},
    event(type,object,id='evt_fixture_default'){return {id,object:'event',created:Math.floor(Date.now()/1000),livemode:false,type,data:{object}}},
    async deliver(event,{tamper=false,timestamp,omitSignature=false}={}){const body=JSON.stringify(event);const signature=signatures.generateTestHeaderString({payload:body,secret,...(timestamp?{timestamp}:{})});const headers={'content-type':'application/json'};if(!omitSignature)headers['stripe-signature']=signature;return webhook.POST(new Request('https://aerotrade.app/api/webhooks/stripe',{method:'POST',headers,body:tamper?body+' ':body}))},
    session(){return structuredClone([...state.sessions.values()][0])},
    failOnce(table,op){state.failures.push({table,op,remaining:1})},
  }
}

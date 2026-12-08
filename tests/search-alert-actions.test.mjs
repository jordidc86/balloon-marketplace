import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as onboarding from '../src/utils/search-alert-onboarding.mjs'
import * as savedSearches from '../src/utils/saved-searches.mjs'

function fixture({user={id:'fixture-user'},premium=true,rpcError=null}={}) {
  const calls={rpc:[],inventory:0,checkout:[],revalidated:[]}
  const profile={is_premium:premium}
  const admin={from:()=>({select(){return this},eq(){return this},async single(){return {data:profile,error:null}}}),async rpc(name,args){calls.rpc.push({name,args});return {data:rpcError?null:'fixture-search-id',error:rpcError}}}
  const session={auth:{async getUser(){return {data:{user}}}},from:admin.from}
  const mocks={
    '@/utils/supabase/server':{createClient:async()=>session,createAdminClient:async()=>admin},
    'next/navigation':{redirect(path){throw Object.assign(new Error('redirect'),{path})}},
    'next/cache':{revalidatePath(path){calls.revalidated.push(path)}},
    '@/utils/search-alert-onboarding.mjs':onboarding,
    '@/utils/saved-searches.mjs':savedSearches,
    '@/utils/saved-search-server':{async readSearchInventory(){calls.inventory++;return {native:[{id:'live-fixture',title:'Ultramagic MK21',status:'ACTIVE_PUBLIC',category:'burners',price:1000,currency:'EUR',location_country:'Spain'}],snapshots:[]}}},
    '@/utils/navigation.mjs':{getApplicationOrigin:()=> 'https://aerotrade.app'},
    '@/utils/site':{siteUrl:'https://aerotrade.app'},
    '@/utils/premium-checkout':{async createPremiumMembershipCheckout(args){calls.checkout.push(args);return {url:'https://checkout.stripe.test/fixture'}}},
    'next/headers':{headers:async()=>({get:()=>null})},
  }
  function load(path) {
    const source=readFileSync(new URL(path,import.meta.url),'utf8')
    const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
    const exports={}
    vm.runInNewContext(code,{exports,require(name){assert.ok(mocks[name],`Unmocked boundary ${name}`);return mocks[name]},FormData,Error,encodeURIComponent},{filename:path})
    return exports
  }
  return {calls,searches:load('../src/app/dashboard/searches/actions.ts'),pricing:load('../src/app/pricing/actions.ts')}
}
function form(consent=true) {
  const f=new FormData();f.set('query','MK21');f.set('scope','category:burners');f.set('country','Spain');if(consent)f.set('alerts_consent','yes');return f
}
async function destination(fn) {try{await fn();assert.fail('Expected redirect')}catch(error){assert.equal(error.message,'redirect');return error.path}}

test('anonymous and non-Premium submissions preserve filters without creating an alert',async()=>{
  const anonymous=fixture({user:null})
  const login=await destination(()=>anonymous.searches.saveCatalogSearch(form()))
  assert.equal(new URL(login,'https://aerotrade.app').searchParams.get('redirectTo'),'/dashboard/searches?q=MK21&category=burners&country=Spain')
  const member=fixture({premium:false})
  const pricing=await destination(()=>member.searches.saveCatalogSearch(form()))
  assert.equal(new URL(pricing,'https://aerotrade.app').searchParams.get('returnTo'),'/dashboard/searches?q=MK21&category=burners&country=Spain')
  assert.equal(anonymous.calls.rpc.length+member.calls.rpc.length,0)
  assert.equal(anonymous.calls.inventory+member.calls.inventory,0)
})

test('saving requires explicit email consent and baselines current matches only after consent',async()=>{
  const f=fixture()
  const rejected=await destination(()=>f.searches.saveCatalogSearch(form(false)))
  assert.match(rejected,/q=MK21/);assert.match(decodeURIComponent(rejected),/confirm.*email alerts/)
  assert.equal(f.calls.inventory,0);assert.equal(f.calls.rpc.length,0)
  assert.equal(await destination(()=>f.searches.saveCatalogSearch(form())),'/dashboard/searches?saved=1')
  assert.equal(f.calls.rpc[0].name,'create_saved_catalog_search')
  assert.equal(f.calls.rpc[0].args.p_user_id,'fixture-user')
  assert.deepEqual(Array.from(f.calls.rpc[0].args.p_seen_keys),['native:live-fixture'])
})

test('duplicate-save failure preserves the draft instead of dropping the filters',async()=>{
  const f=fixture({rpcError:{code:'23505'}})
  const path=await destination(()=>f.searches.saveCatalogSearch(form()))
  const params=new URL(path,'https://aerotrade.app').searchParams
  assert.equal(params.get('q'),'MK21');assert.equal(params.get('category'),'burners');assert.equal(params.get('error'),'This search is already saved')
})

test('preview never creates a search or checkout and membership is verified before checkout',async()=>{
  const f=fixture()
  assert.match(await destination(()=>f.searches.previewSearchAlert(form())),/^\/pricing\?returnTo=/)
  assert.equal(f.calls.rpc.length,0);assert.equal(f.calls.checkout.length,0)
  const checkout=new FormData();checkout.set('returnTo','/dashboard/searches?q=MK21&category=burners&country=Spain')
  assert.equal(await destination(()=>f.pricing.createPremiumCheckout(checkout)),checkout.get('returnTo'))
  assert.equal(f.calls.checkout.length,0)
})

test('checkout sends validated search filters to both return paths and never activates an alert',async()=>{
  const f=fixture({premium:false})
  const checkout=new FormData();checkout.set('returnTo','/dashboard/searches?q=MK21&category=burners&country=Spain')
  assert.equal(await destination(()=>f.pricing.createPremiumCheckout(checkout)),'https://checkout.stripe.test/fixture')
  assert.equal(f.calls.checkout[0].successPath,checkout.get('returnTo')+'&premium_payment=processing')
  assert.equal(new URL(f.calls.checkout[0].cancelPath,'https://aerotrade.app').searchParams.get('returnTo'),checkout.get('returnTo'))
  assert.equal(f.calls.rpc.length,0)
})

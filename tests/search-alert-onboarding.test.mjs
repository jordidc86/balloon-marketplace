import test from 'node:test'
import assert from 'node:assert/strict'
import {searchAlertDraft,searchAlertSetupPath,searchAlertReturnPath,searchAlertPricingPath,searchAlertFormDraft} from '../src/utils/search-alert-onboarding.mjs'

test('equipment filters survive the catalogue, pricing, sign-in and checkout return journey',()=>{
  for(const input of [{query:'MK21',country:'Spain',category:'burners'}, {q:'N77',manufacturer:'cameron'}, {category:'bottom-end'}, {}]) {
    const setup=searchAlertSetupPath(input)
    assert.deepEqual(searchAlertDraft(Object.fromEntries(new URL(setup,'https://aerotrade.app').searchParams)),searchAlertDraft(input))
    const pricing=searchAlertPricingPath(input)
    const login='/login?redirectTo='+encodeURIComponent(pricing)
    const afterLogin=new URL(login,'https://aerotrade.app').searchParams.get('redirectTo')
    const returnTo=new URL(afterLogin,'https://aerotrade.app').searchParams.get('returnTo')
    assert.equal(searchAlertReturnPath(returnTo),setup)
  }
})

test('checkout rejects unrelated paths, external destinations and invalid equipment filters',()=>{
  for(const input of ['//evil.example','https://evil.example','/admin','/\\evil.example','/dashboard/searches#private','/dashboard/searches?q=https://evil.example','/dashboard/searches?q=buyer@example.com','/dashboard/searches?category=admin',null]) {
    assert.equal(searchAlertReturnPath(input),'/dashboard/searches')
  }
  assert.equal(searchAlertReturnPath('/dashboard/searches?q=N77&token=secret&redirect=https://evil.example'),'/dashboard/searches?q=N77')
  assert.throws(()=>searchAlertSetupPath({query:'x'.repeat(101)}))
})

test('setup form supports a keyword, a category, a manufacturer or a country without mixing incompatible filters',()=>{
  const form=new FormData()
  form.set('query','MK21');form.set('scope','category:burners');form.set('country','Spain')
  assert.deepEqual(searchAlertFormDraft(form),{query:'MK21',category:'burners',country:'Spain',manufacturer:''})
  form.set('scope','manufacturer:ultramagic');form.set('category','burners')
  assert.equal(searchAlertFormDraft(form).category,'')
  assert.equal(searchAlertFormDraft(form).manufacturer,'ultramagic')
  for(const scope of ['admin:all','category:invented','manufacturer:ultramagic:extra']) {
    form.set('scope',scope);assert.throws(()=>searchAlertFormDraft(form))
  }
  assert.throws(()=>searchAlertFormDraft(new FormData()))
  const countryOnly=new FormData();countryOnly.set('country','Spain')
  assert.equal(searchAlertFormDraft(countryOnly).country,'Spain')
})

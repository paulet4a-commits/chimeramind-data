import test from 'node:test';
import assert from 'node:assert/strict';
import {publicCatalog, readPublic} from '../src/public-catalog.mjs';
import {pricingTable} from '../src/render.mjs';
const actor = {name:'test',username:'webdatatools',title:'Test',id:'test',stats:{totalRuns:0,totalUsers30Days:0},
    currentPricingInfo:{pricingModel:'PAY_PER_EVENT',pricingPerEvent:{actorChargeEvents:{item:{isPrimaryEvent:true,eventTitle:'item',
        eventTieredPricingUsd:{FREE:{tieredEventPriceUsd:1},GOLD:{tieredEventPriceUsd:0.5}}}}}}};
const baseline = {test:{price:{unit:'item',usd:1,tiers:{FREE:1,GOLD:0.5,PLATINUM:0.5,DIAMOND:0.5}},prefill:{limit:1}}};
const listed = async () => ({total:1,items:[actor]});
test('public Store checks rates and keeps the reviewed input, hiding obsolete tier labels',async()=>{
    const out=await publicCatalog(baseline,listed);
    assert.deepEqual(out.test.prefill,baseline.test.prefill);
    assert.doesNotMatch(pricingTable(out.test),/Enterprise/);
    assert.match(pricingTable(out.test),/Business/);
    const changed=structuredClone(baseline);
    changed.test.price.tiers.GOLD=0.7;
    await assert.rejects(publicCatalog(changed,listed),/Tier drift/);
});
test('unknown, foreign, duplicate, missing and incomplete listings stop publication',async()=>{
    for(const items of [[],[actor,actor],[{...actor,name:'unknown'}],[{...actor,username:'other'}]]) {
        await assert.rejects(publicCatalog(baseline,async()=>({items,total:items.length})));
    }
    await assert.rejects(publicCatalog(baseline,async()=>({items:[actor],total:2})));
    await assert.rejects(publicCatalog({...baseline,extra:{}},listed));
    await assert.rejects(readPublic('acts/other/runs'),/Unknown public endpoint/);
});
test('retirement requires the public owner record and a deprecated flag',async()=>{
    const old={...baseline,'reddit-scraper':{name:'reddit-scraper'}};
    const get=flag=>async path=>path.startsWith('store?')?listed():{name:'reddit-scraper',username:'webdatatools',isPublic:true,isDeprecated:flag};
    await assert.rejects(publicCatalog(old,get(false)),/Unverified retirement/);
    assert.equal((await publicCatalog(old,get(true)))['reddit-scraper'].deprecated,true);
});

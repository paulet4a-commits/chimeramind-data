import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {extraRates, primaryPrice} from '../src/apify.mjs';
import {money, pricingTable} from '../src/render.mjs';
import {publicCatalog} from '../src/public-catalog.mjs';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/actors.json',import.meta.url)));
const item = {eventTitle:'place',isPrimaryEvent:true,eventTieredPricingUsd:{FREE:{tieredEventPriceUsd:0.0008},GOLD:{tieredEventPriceUsd:0.00048}}};
const prices = events => ({pricingInfos:[{pricingModel:'PAY_PER_EVENT', pricingPerEvent:{actorChargeEvents:events}}]});
const start = {eventPriceUsd:0.00005,isOneTimeEvent:true};
const mail = {eventTitle:'E-mail found',eventTieredPricingUsd:{FREE:{tieredEventPriceUsd:0.0012}}};
test('event prices retain sub-cent precision without floating point noise',()=>{
    for (const [rate,text] of [[0.000097,'$0.097'],[0.000024,'$0.024'],[0.000105,'$0.105'],[0.000175,'$0.175'],[0.0008,'$0.80'],[0.002,'$2']]) {
        assert.equal(money(rate), text);
    }
});

test('public pricing includes starts and optional event fees without inferring a missing tier',async()=>{
    const d=prices({'apify-actor-start':start,place:item,'email-found':mail});
    const a={name:'sample',title:'Sample',username:'webdatatools',id:'s',stats:{totalUsers30Days:0,totalRuns:0},currentPricingInfo:d.pricingInfos[0]};
    const out=await publicCatalog({sample:{price:primaryPrice(d)}},async()=>({items:[a],total:1}));
    const html=pricingTable(out.sample);
    assert.match(html,/Per Actor Start event/);
    assert.match(html,/Per E-mail found event/);
    assert.equal(html.match(/\$0\.00005</g).length,2);
    assert.equal(html.match(/\$0\.0012</g).length,1);
    assert.match(html,/—<\/td>/);
    assert.match(html,/\$0\.80</);
});
test('no start event is invented and malformed supplemental pricing fails closed',()=>{
    assert.deepEqual(extraRates(prices({item})),[]);
    assert.throws(()=>extraRates(prices({item,extra:{eventPriceUsd:-2}})));
    assert.throws(()=>extraRates(prices({item,extra:{}})));
    const d=prices({item,'apify-actor-start':{eventTieredPricingUsd:{FREE:{tieredEventPriceUsd:0}}}});
    assert.equal(extraRates(d)[0].rates.FREE,0);
});
test('travel examples stay valid relative to each run',()=>{
    assert.equal(catalog['google-flights-scraper'].prefill.departureDates,'+30 days');
    const hotel=catalog['google-hotels-scraper'].prefill;
    assert.deepEqual([hotel.checkIn,hotel.checkOut],['+30 days','+33 days']);
});
test('guides with start fees avoid absolute zero-cost promises and stale trip dates',()=>{
    const base=new URL('../content/guides/',import.meta.url);
    for (const f of fs.readdirSync(base).filter(x=>x.endsWith('.md'))) {
        const body=fs.readFileSync(new URL(f,base),'utf8');
        assert.doesNotMatch(body,/\bcosts? nothing\b|\bpay nothing\b|\band no charge\b/i,f);
        if(f==='google-flights-scraper.md'||f==='trendyol-scraper-api.md') {
            assert.ok(body.includes('{{price}}'));
            assert.doesNotMatch(body,/\$[0-9.]+ per 1,000/);
        }
        if (f==='google-flights-scraper.md') assert.match(body,/"departureDates": "\+30 days; \+37 days"/);
    }
});

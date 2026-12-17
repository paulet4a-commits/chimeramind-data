import assert from 'node:assert/strict';
import { primaryPrice, extraRates } from './apify.mjs';

// The public Store lists active Actors only. Keep the reviewed retirement explicit.
export async function publicCatalog(baseline, read) {
    const listing = await read('store?username=webdatatools&limit=1000');
    assert.ok(Array.isArray(listing.items) && listing.items.length === listing.total && listing.total > 0, 'Incomplete Store response');
    const out = {};
    for (const a of listing.items) {
        const b = baseline[a.name];
        assert.ok(b && Object.hasOwn(baseline, a.name) && !out[a.name] && a.username === 'webdatatools' && a.id, 'Unexpected Store entry');
        assert.ok(a.currentPricingInfo?.pricingModel === 'PAY_PER_EVENT', 'Review billing model for ' + a.name);
        const p = primaryPrice({pricingInfos:[a.currentPricingInfo]});
        assert.ok(p && p.unit === b.price.unit && p.usd === b.price.usd, 'Primary price drift for ' + a.name);
        const expected = {...b.price.tiers};
        // Two legacy labels disappeared from Store. Never infer or advertise their prices.
        for (const tier of ['PLATINUM','DIAMOND']) {
            if (!(tier in p.tiers) && expected[tier] === expected.GOLD) delete expected[tier];
        }
        assert.deepEqual(p.tiers, expected, 'Tier drift for ' + a.name);
        assert.ok(Number.isInteger(a.stats?.totalUsers30Days) && Number.isInteger(a.stats.totalRuns), 'Missing usage for ' + a.name);
        out[a.name] = {...b, title:a.title, description:a.description?.trim() || b.description,
            icon:a.pictureUrl ?? null, users30:a.stats.totalUsers30Days, runs:a.stats.totalRuns,
            categories:a.categories, extraRates:extraRates({pricingInfos:[a.currentPricingInfo]}), publishedTiers:Object.keys(p.tiers)};
        if (!out[a.name].extraRates.length) delete out[a.name].extraRates;
    }
    for (const name of Object.keys(baseline)) {
        if (Object.hasOwn(out,name)) continue;
        assert.equal(name,'reddit-scraper','Missing public Actor: ' + name);
        const d = await read('acts/webdatatools~reddit-scraper');
        assert.ok(d.name === name && d.username === 'webdatatools' && d.isPublic === true && d.isDeprecated === true,
            'Unverified retirement');
        out[name] = {...baseline[name], deprecated:true};
    }
    return out;
}

export async function readPublic(endpoint) {
    if (!['store?username=webdatatools&limit=1000','acts/webdatatools~reddit-scraper'].includes(endpoint)) throw Error('Unknown public endpoint');
    const res = await fetch('https://api.apify.com/v2/' + endpoint, {redirect:'error',signal:AbortSignal.timeout(30000)});
    if (!res.ok) throw Error('Public Store read failed: HTTP ' + res.status);
    return (await res.json()).data;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {firstRun} from '../src/first-run.mjs';
import {QUICKSTARTS} from '../src/quickstarts.mjs';

test('only matching recipes are offered, including both YouTube recipes', () => {
    for (const {actor} of QUICKSTARTS) {
        const html = firstRun({name:actor,prefill:{unused:true}});
        assert.ok(!html.includes('unused'));
        for (const r of QUICKSTARTS) {
            assert.equal(html.includes('href="/start/'+r.slug+'/"'), r.actor===actor);
            assert.equal(html.includes('href="/start/'+r.slug+'/#compare"'), r.actor===actor && Boolean(r.key));
        }
    }
});
test('input preview escapes example values and never initiates a run', () => {
    const html = firstRun({name:'demo',prefill:{query:'</code><img onerror=alert(1)>'}});
    assert.ok(html.includes('&lt;img'));
    assert.ok(html.includes('href="/inputs/demo.json" download'));
    assert.doesNotMatch(html,/<img|api\.apify\.com|<form|fetch\(/);
});
test('empty defaults send the buyer to the input form without a blank template', () => {
    for (const prefill of [undefined,{},null]) {
        const out = firstRun({name:'demo',prefill});
        assert.match(out,/data-first-run="configure"/);
        assert.doesNotMatch(out,/download|Copy JSON/);
    }
});

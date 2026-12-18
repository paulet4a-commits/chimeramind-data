import test from 'node:test';
import assert from 'node:assert/strict';
import {firstRun, serpIntro} from '../src/first-run.mjs';
import {readFileSync} from 'node:fs';
import {parseFrontmatter, renderGuide} from '../src/render.mjs';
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

test('SERP example separates reported totals, truncated samples and resolved links', () => {
    const now = Date.parse('2026-12-18T00:00:00Z');
    const sample = {runId:'sample', finishedAt:'2026-10-03T00:00:00Z', items:[{
        query:'<img>', organicCount:6, organicResults:[{url:'https://example.org'}, {url:null}]
    }]};
    const html = serpIntro(sample, now);
    assert.match(html, /Archived example · 2026-10-03/);
    assert.match(html, /&lt;img&gt;.*6 organic listings.*shows 2 of them, including 1 with a destination URL/);
    for (const value of [null, {...sample,finishedAt:'2030-01-01'}, {...sample,items:[{}]}]) {
        const generic = serpIntro(value, now);
        assert.match(generic, /accepted search page/);
        assert.doesNotMatch(generic, /reported|&lt;img&gt;/);
    }
});

test('job guide explains both sample shapes, partial runs and empty boards', () => {
    const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
    const {body,meta} = parseFrontmatter(read('content/guides/greenhouse-lever-job-board-scraper.md'));
    const actor = JSON.parse(read('data/actors.json'))[meta.actor];
    const sample = JSON.parse(read('data/samples/hiring-signals.json'));
    const {html,faq} = renderGuide(body, actor, sample);
    const windows = body.replace(/\r?\n/g, '\r\n');
    assert.deepEqual(renderGuide(windows, actor, sample).faq, renderGuide(windows.replace(/\r/g, ''), actor, sample).faq);
    assert.match(html, /jobId.*totalJobs.*<figure class="sample"/s);
    assert.match(html, /OUTPUT\.partial/);
    assert.doesNotMatch(html, /missing IDs are closed|\{\{/);
    assert.ok(faq.some(({a}) => a.includes('NO_OPEN_JOBS') && a.includes('SOURCE_UNAVAILABLE')));
});

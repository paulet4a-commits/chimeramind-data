import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderGuide } from '../src/render.mjs';

test('daily jobs starter matches the copyable feed and comparison links', () => {
    const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    const guide = read('content/guides/linkedin-jobs-scraper.md');
    const input = JSON.parse(read('public/assets/linkedin-jobs-daily.json'));
    assert.deepEqual(JSON.parse(guide.split('```json')[1].split('```')[0]), input);
    assert.equal(input.onlyNewJobs, true);
    assert.equal(input.checkClosedJobs, false);
    assert.match(input.monitorStoreName, /^[a-z0-9-]+$/);
    assert.equal(input.maxJobs, 25);
    const { html } = renderGuide(guide.slice(guide.indexOf('For an occasional'), guide.indexOf('## How it works')) + guide.slice(guide.indexOf('## LinkedIn Jobs scraper alternatives')));
    assert.ok(html.includes('id="linkedin-jobs-scraper-alternatives"'));
    assert.ok(html.includes('href="/assets/linkedin-jobs-daily.json"'));
    assert.equal((html.match(/href="https:\/\/apify.com\//g) ?? []).length, 4);
});

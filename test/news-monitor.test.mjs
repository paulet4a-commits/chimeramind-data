import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { watchInputs, mergeExports, toCSV } from '../public/assets/news-monitor.mjs';
import { newsMonitor } from '../src/news-monitor.mjs';
import { WORKFLOWS } from '../src/growth.mjs';

test('one phrase creates separate bounded monitors, rejecting unsafe names', () => {
    const {news, releases} = watchInputs(' funding ', 'deals');
    assert.deepEqual(news.queries, ['funding']);
    assert.deepEqual(releases.keywords, news.queries);
    assert.equal(news.timeRange, '1d');
    assert.equal(releases.sinceHours, 24);
    assert.equal(news.maxItems, 20);
    assert.equal(releases.maxItemsPerSource * releases.sources.length, 20);
    assert.equal(news.monitorStoreName, 'deals-news');
    assert.equal(releases.monitorStoreName, 'deals-releases');
    for (const name of ['', '-', 'watch list', 'x'.repeat(51)]) assert.throws(() => watchInputs('x', name));
    assert.throws(() => watchInputs(' ', 'ok'));
});

test('merge links to the original release, deduplicates GUIDs and falls back to Google', () => {
    const release = { title: 'Release', url: 'https://example.org/pr', guid: 'a', publishedAt: '2026-12-01' };
    const article = { title: 'News', googleUrl: 'https://example.org/rss', publisherUrl: null, guid: 'a', publishedAt: '2026-12-02' };
    const result = mergeExports([article, { ...article, googleUrl: 'https://example.org/second' },
        { ...article, guid: 'b', publisherUrl: release.url }, null, { ...article, error: 'feed' },
        { title: 'Bad', publisherUrl: 'javascript:void(0)' }], [release]);
    assert.deepEqual(result.rows.map(r => [r[0], r[4]]), [['News',article.googleUrl], ['Release',release.url]]);
    assert.equal(result.skipped,3);
    assert.equal(result.duplicates,2);
    assert.throws(() => mergeExports({}, []));
    assert.throws(() => mergeExports([release], [article]));
    assert.deepEqual(mergeExports([], []).rows, []);
});

test('CSV escapes Unicode, quotes, line breaks and spreadsheet formulas', () => {
    const csv = toCSV([['News','+4','\t=1','İş, "a"\nb','https://example.org']]);
    assert.ok(csv.includes('"İş, ""a""\nb"'));
    assert.ok(csv.includes("'\t=1"));
    assert.ok(csv.includes("'+4"));
    assert.ok(csv.startsWith('\uFEFF'));
});

test('two price cards use catalog tiers and attributed Store links with static downloads', () => {
    const actors = JSON.parse(fs.readFileSync(new URL('../data/actors.json', import.meta.url)));
    const html = newsMonitor(actors);
    const workflow = WORKFLOWS.find(w => w.slug === 'news-monitor');
    assert.deepEqual(workflow.actors, ['google-news-scraper', 'press-release-monitor']);
    for (const name of workflow.actors) assert.ok(html.includes('source_actor=' + name));
    assert.equal(html.match(/source_page=%2Fworkflows%2Fnews-monitor%2F/g).length,2);
    assert.equal(html.match(/href="\/templates\/monitor-\w+\.json"/g).length,2);
    assert.ok(html.includes('/assets/news-monitor.mjs'));
});

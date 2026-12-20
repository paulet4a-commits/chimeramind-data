import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newsMonitor} from '../src/news-monitor.mjs';
import {topicBrief} from '../public/templates/news-brief/brief.mjs';
import '../public/templates/news-brief/brief.test.mjs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
test('Google News offers the no-network demo first and keeps paid runs separate', () => {
    const html = newsMonitor(read('../data/actors.json'));
    const prefix = '/templates/news-brief/';
    const demo = prefix + 'offline-demo.n8n.json';
    for (const name of ['offline-demo.n8n.json', 'example.json', 'brief.mjs', 'README.md']) {
        assert.ok(html.includes('download href="' + prefix + name + '"'));
        assert.ok(readFileSync(new URL('../public' + prefix + name, import.meta.url)).length);
    }
    assert.ok(html.indexOf(demo) < html.indexOf('/templates/google-news-brief.n8n.json'));
    assert.match(html, /Live starts can cost money even with zero results/);
    const workflow = read('../public' + demo);
    const run = (node, items) => new Function('$input', node.parameters.jsCode)({ all: () => items });
    const rows = run(workflow.nodes[1], [{json:{}}]);
    assert.deepEqual(run(workflow.nodes[2], rows)[0].json, topicBrief(read('../public' + prefix + 'example.json')));
});

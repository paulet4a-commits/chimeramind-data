import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { topicBrief, examples } from '../public/assets/topic-brief.mjs';
import { newsBriefWorkflow, newsInput } from '../src/news-brief.mjs';
import { newsMonitor } from '../src/news-monitor.mjs';

test('three articles keep six label matches and the same ID never inflates counts', () => {
    const b=topicBrief([...examples,...examples]);
    assert.equal(b.uniqueArticles,3);
    assert.equal(b.matches,6);
    assert.deepEqual(b.topics.map(x=>x.articles),[2,2,2]);
    assert.ok(b.text.includes('electric vehicles / battery recycling / battery research'));
    assert.equal(b.text.split(examples[0].title).length,2);
    const row={...examples[0],matchedQueries:['new tag','new tag','__proto__']};
    const other={...examples[1],publishedAt:'2026-01-01T10:00:00Z'};
    const merged=topicBrief([examples[0],row,other]);
    assert.equal(merged.articles[0].guid,other.guid);
    assert.equal(merged.articles[1].matchedQueries.length,5);
    assert.equal(merged.topics.find(t=>t.name==='__proto__').articles,1);
});
test('invalid exports or ambiguous IDs stop before generating a briefing', () => {
    for(const bad of [{error:'timeout'},{title:''},{guid:null},{matchedQueries:[]},{matchedQueries:['']},
        {googleUrl:'javascript:alert(1)'},{googleUrl:'https://news.google.com@untrusted.test/path'}])
        assert.throws(()=>topicBrief([{...examples[0],...bad}]));
    assert.throws(()=>topicBrief({}));
    assert.throws(()=>topicBrief(Array(5001).fill(examples[0])));
    assert.throws(()=>topicBrief([examples[0],{...examples[0],title:'Different'}]),/Conflicting/);
    assert.match(topicBrief([]).text,/Check run status/);
});
test('the downloaded workflow previews offline and uses the same classifier as the browser', () => {
    const wf=JSON.parse(JSON.stringify(newsBriefWorkflow()));
    const find=t=>wf.nodes.find(n=>n.type==='n8n-nodes-base.'+t);
    const next=(n,i=0)=>wf.nodes.find(x=>x.name===wf.connections[n.name].main[i][0].node);
    const config=next(find('manualTrigger')), gate=next(config);
    assert.equal(config.parameters.assignments.assignments[0].value,false);
    assert.equal(wf.active,false);
    const testFlag=new Function('$json','return ('+gate.parameters.conditions.conditions[0].leftValue.slice(3,-2)+')');
    for (const val of [false,undefined,1,'true']) assert.equal(testFlag({liveMode:val}),false);
    assert.equal(testFlag({liveMode:true}),true);
    const demo=next(gate,1), http=next(gate), report=next(demo);
    assert.equal(next(http),report);
    assert.equal(http,find('httpRequest'));
    const run=(n,items)=>new Function('$input',n.parameters.jsCode)({all:()=>items});
    const sample=run(demo,[{json:{liveMode:false}}]);
    assert.deepEqual(run(report,sample)[0].json,topicBrief(examples));
    assert.equal(run(report,[{json:{}}])[0].json.uniqueArticles,0);
    assert.equal(http.retryOnFail,false);
    assert.deepEqual(JSON.parse(http.parameters.jsonBody),newsInput);
    assert.deepEqual(http.parameters.queryParameters.parameters,[{name:'maxTotalChargeUsd',value:'0.02'}]);
    assert.ok(newsInput.includeMatchedQueries && newsInput.monitorStoreName);
    assert.equal(newsInput.maxItems,20);
    assert.equal(newsInput.maxItemsPerQuery,10);
    assert.ok(wf.nodes.every(n=>!n.credentials&&!/gmail|sendEmail|schedule/i.test(n.type)));
    assert.deepEqual(wf.pinData,{});
});
test('the n8n download, separate multi-topic example, attributed link and per-run math are visible', () => {
    const actors=JSON.parse(fs.readFileSync(new URL('../data/actors.json',import.meta.url),'utf8'));
    actors['google-news-scraper'].price.tiers.FREE=0.0005;
    const html=newsMonitor(actors);
    assert.match(html,/20 saved articles cost \$0\.01 plus start fees/);
    assert.match(html,/news_brief_20261218/);
    assert.ok(html.includes('/templates/google-news-brief.n8n.json') && html.includes('/templates/google-news-topics.json'));
    assert.ok(html.includes('/assets/topic-brief.mjs') && html.includes('/assets/news-monitor.mjs'));
});

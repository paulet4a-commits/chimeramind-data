import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { page } from '../src/layout.mjs';
import { createHash } from 'node:crypto';
import { notes,reviewedFacts,lesson,eventBudget,homeExamples } from '../src/field-notes.mjs';
import { estimate,usd } from '../public/assets/event-budget.mjs';

const read = path => JSON.parse(fs.readFileSync(new URL('../data/'+path+'.json',import.meta.url),'utf8'));
const actors=read('actors');
const sample = slug => read('samples/'+slug);
const slugs=Object.keys(notes);

test('ten separate tasks link to real, reviewed examples and an active related tool',()=>{
    const html=homeExamples(actors,sample);
    assert.equal(slugs.length,10);
    assert.equal(new Set(slugs.map(s=>notes[s].title)).size,10);
    for(const slug of slugs){
        assert.ok(actors[slug] && !actors[slug].deprecated);
        assert.ok(notes[notes[slug].next]);
        assert.ok(html.includes('/tools/'+slug+'/'));
        const data=sample(slug);
        const facts=reviewedFacts(slug,data);
        assert.equal(facts.length,3);
        const page=lesson(actors[slug],data);
        assert.ok(page.includes(data.finishedAt.slice(0,10)));
        assert.ok(page.includes(notes[slug].finding));
    }
});
test('a different capture or changed row cannot inherit the old interpretation',()=>{
    const slug='google-maps-scraper',data=sample(slug);
    for(const altered of [null,{}, {...data,runId:'different'}, {...data,items:[{rating:1}]}]){
        assert.equal(lesson(actors[slug],altered),'');
    }
});
test('real archive keeps billed page, organic count and URL availability distinct',()=>{
    const s='google-search-scraper';
    assert.deepEqual(reviewedFacts(s,sample(s)).map(x=>x[1]),[6,3,2]);
    const h='hiring-signals';
    assert.deepEqual(reviewedFacts(h,sample(h)).map(x=>x[1]),[2,12,2]);
});
test('fees use primary quantity, one or more start charges and secondary events independently',()=>{
    assert.equal(estimate([.0033,.00005],[100,1]),.33005);
    assert.equal(estimate([.000097,.00005],[0,3]),.00015);
    assert.equal(usd(estimate([.000097,.00005,.002],[100,1,2])),'$0.01375');
    for(const bad of [-1,0.1,NaN,1000001,undefined])assert.equal(estimate([.001],[bad]),null);
    assert.equal(estimate([.003],[]),null);
    assert.equal(estimate([undefined],[1]),null);
});
test('a missing rate hides the estimate and event labels are escaped',()=>{
    const actor=actors['google-search-scraper'];
    const start={id:'apify-actor-start',rates:{flat:.00005}};
    const more={id:'extra',label:'<item>',rates:{FREE:.10}};
    const html=eventBudget({...actor,extraRates:[start,more]});
    assert.match(html,/min="1"/);
    assert.match(html,/&lt;item&gt;/);
    assert.match(html,/0\.33005/);
    assert.equal(eventBudget({...actor,extraRates:[{...more,rates:{GOLD:1}}]}),'');
});

test('example pages request the current stylesheet even after a cached visit',()=>{
    const css=fs.readFileSync(new URL('../public/assets/site.css',import.meta.url));
    const digest=createHash('sha256').update(css).digest('hex').slice(0,12);
    const props={title:'Example',description:'Test',body:'',actors,path:'/'};
    assert.ok(page({...props,hasExamples:true}).includes('/assets/site.css?v='+digest+'"'));
    assert.ok(page(props).includes('href="/assets/site.css"'));
});

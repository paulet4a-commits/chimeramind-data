import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {topicBrief} from './brief.mjs';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)));
const rows=read('example.json');
test('fictional sample has three articles and six distinct article/topic pairs',()=>{
 const b=topicBrief(rows);
 assert.equal(b.uniqueArticles,3);
 assert.equal(b.matches,6);
 assert.deepEqual(b.topics.map(t=>t.articles),[2,2,2]);
});
test('a repeat ID merges tags and skips repeated matches',()=>{
 const b=topicBrief([...rows,rows[0],{...rows[1],matchedQueries:['battery research','battery research']}]);
 assert.equal(b.uniqueArticles,3);assert.equal(b.matches,7);
});
test('different IDs remain distinct even if the title matches',()=>{
 assert.equal(topicBrief([rows[1],{...rows[1],guid:'different'}]).uniqueArticles,2);
});
test('conflicts, missing tags, malformed links and error rows are rejected',()=>{
 for(const change of [{title:'changed'},{matchedQueries:[]},{googleUrl:'https://other.example/'},{errorCode:'FAILED'}])
  assert.throws(()=>topicBrief([rows[0],{...rows[0],...change}]));
});
test('empty, malformed and oversized exports are handled explicitly',()=>{
 assert.equal(topicBrief([]).uniqueArticles,0);assert.match(topicBrief([]).text,/No rows/);
 assert.throws(()=>topicBrief({}));assert.throws(()=>topicBrief(Array(5001)));
});
test('manual-only example with no network nodes and matching code',()=>{
 const flow=read('offline-demo.n8n.json');
 assert.equal(flow.active,false);
 assert.deepEqual(flow.nodes.map(n=>n.type.split('.').at(-1)),['manualTrigger','code','code','stickyNote']);
 for(let i=0;i<2;i++) assert.equal(flow.connections[flow.nodes[i].name].main[0][0].node,flow.nodes[i+1].name);
 assert.equal(flow.nodes[1].parameters.jsCode.trim().startsWith('return ['),true);
 assert.ok(flow.nodes[2].parameters.jsCode.includes(topicBrief.toString()));
 const source=flow.nodes[1].parameters.jsCode;
 assert.deepEqual(JSON.parse(source.slice(7,source.indexOf('.map(json'))),rows);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {linkedInSheet, sheetRows, columns} from '../src/linkedin-sheet.mjs';

const post = {postId:'7301234567890123456',companyName:'Example',text:'Post',
    postUrl:'https://www.linkedin.com/posts/example',scrapedAt:'2026-12-16T08:00:00Z',reactions:0,comments:3};
const pack = r => ({json:r});

test('manual workflow requires user credentials and a destination, with bounded billing and no retries',()=>{
    const f = JSON.parse(JSON.stringify(linkedInSheet()));
    assert.equal(f.active,false);
    const [trigger,request,code,sheet] = f.nodes;
    assert.equal(trigger.type,'n8n-nodes-base.manualTrigger');
    assert.equal(request.retryOnFail,false);
    assert.equal(request.parameters.url,'https://api.apify.com/v2/acts/webdatatools~linkedin-company-posts-scraper/run-sync-get-dataset-items?maxTotalChargeUsd=0.10');
    assert.deepEqual(JSON.parse(request.parameters.jsonBody),{companies:['microsoft'],onlyNew:false});
    assert.ok(f.nodes.every(n=>!n.credentials));
    for (const [a,b] of [[trigger,request],[request,code],[code,sheet]]) assert.equal(f.connections[a.name].main[0][0].node,b.name);
    assert.equal(sheet.parameters.operation,'appendOrUpdate');
    assert.equal(sheet.parameters.documentId.value,'');
    assert.equal(sheet.parameters.sheetName.value,'');
    assert.equal(sheet.parameters.options.cellFormat,'RAW');
    assert.deepEqual(sheet.parameters.columns.matchingColumns,['postKey']);
    assert.deepEqual(sheet.parameters.columns.schema.map(s=>s.id),columns);
});

test('exported Code node maintains keys without rounding, keeping distinct posts and zero counts',()=>{
    const code=linkedInSheet().nodes[2].parameters.jsCode;
    const apply=items=>runInNewContext('(()=>{'+code+'})()',{$input:{all:()=>items.map(pack)}},{timeout:1000});
    const first=apply([post,{...post,postId:'7301234567890123457'}]);
    assert.equal(first[0].json.postKey,'li:'+post.postId);
    assert.notEqual(first[0].json.postKey,first[1].json.postKey);
    assert.deepEqual(Object.keys(first[0].json),columns);
    assert.equal(first[0].json.reactions,0);
    const later=apply([{...post,postId:'urn:li:activity:'+post.postId,reactions:14}]);
    assert.equal(later[0].json.postKey,first[0].json.postKey);
    assert.equal(later[0].json.reactions,14);
});
test('bad data and duplicate keys stop the batch, and formulas are escaped',()=>{
    for (const change of [{postId:Number(post.postId)},{postUrl:'https://linkedin.com.example.org/posts/abc'},
        {scrapedAt:'?'},{partial:true},{error:'failed'},{reactions:-1},{comments:'20'}]) {
        assert.throws(()=>sheetRows([pack({...post,...change})]));
    }
    assert.throws(()=>sheetRows([pack(post),pack({...post,postId:'urn:li:activity:'+post.postId})]),/Duplicate/);
    for (const text of ['=1+2','  +1','\t@sum','-1']) assert.equal(sheetRows([pack({...post,text})])[0].json.text,"'"+text);
});

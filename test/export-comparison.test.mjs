import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compareExports as diff, comparisonFrame} from '../src/export-comparison.mjs';

test('post feed keeps large IDs exact, tracks engagement and separates absent rows',()=>{
    const p={postId:'9999999999999999999',text:'<test>',comments:1};
    const r=diff('postId',[p,{...p,postId:'a'}],[{...p,comments:2},{...p,postId:'b'}]);
    assert.deepEqual(r.changes[0].fields,['comments']);
    assert.equal(r.changes[0].id[0],p.postId);
    assert.equal(r.added[0].postId,'b');
    assert.deepEqual(r.absent,[['a']]);
    assert.throws(()=>diff('postId',[p],[{...p,postId:Number(p.postId)}]),/unsafe postId/);
});
test('markdown ignores crawl timestamps and rejects omitted or failed pages',()=>{
    const p={url:'https://example.org/page',markdown:'# Hi'};
    assert.equal(diff('url',[p],[{...p,scrapedAt:'later'}]).unchanged,1);
    assert.equal(diff('url',[p],[{...p,markdown:'different'}]).changes.length,1);
    for(const bad of [{markdown:null},{statusCode:404},{partial:true},{error:'failed'}])
        assert.throws(()=>diff('url',[p],[{...p,...bad}]));
});
test('marketplace and currency guards prevent spurious price changes',()=>{
    const p={itemId:'1',price:20,currency:'MYR',country:'MY'};
    const r=diff('itemId',[p],[{...p,price:15},{...p,country:'SG',currency:'SGD'}]);
    assert.equal(r.changes[0].delta,-5);
    assert.equal(r.changes[0].percent,-25);
    assert.equal(r.added.length,1);
    assert.throws(()=>diff('itemId',[p],[{...p,currency:'SGD'}]),/Currency/);
    assert.throws(()=>diff('itemId',[p],[{...p,price:null}]),/Price/);
});
test('rent snapshots exclude sales, handle zero and reject duplicates or empty input',()=>{
    const p={listingId:'7',type:'rent',priceTwd:0};
    assert.equal(diff('listingId',[p],[{...p,priceTwd:24000}]).changes[0].percent,null);
    for(const rows of [[{...p,type:'sale'}],[p,p],[],new Array(20001),[null],{}])
        assert.throws(()=>diff('listingId',[p],rows));
});
test('standalone input frame has no same-origin access and permits only its own script hash',()=>{
    for(const key of ['postId','itemId','listingId','url']){
        const html=comparisonFrame(key);
        assert.match(html,/sandbox="allow-scripts allow-downloads"/);
        const doc=html.match(/srcdoc="([^"]+)"/)[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&');
        const js=doc.match(/<script>([\s\S]+)<\/script>/)[1];
        assert.ok(doc.includes("default-src 'none'; script-src 'sha256-"+createHash('sha256').update(js).digest('base64')+"'"));
        assert.doesNotMatch(js,/fetch\(|localStorage|sessionStorage|innerHTML|postMessage|XMLHttpRequest/);
    }
});

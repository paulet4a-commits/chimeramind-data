import { QUICKSTARTS, n8nStarter } from './quickstarts.mjs';

export const columns = ['postKey','companyName','postUrl','text','reactions','comments','scrapedAt'];

// This function travels inside the exported n8n Code node. Keep it self-contained.
export function sheetRows(items) {
    const seen = new Set();
    const safe = value => {
        if (typeof value !== 'string') return '';
        return /^[\s\uFEFF]*[=+@-]/.test(value) ? "'" + value : value;
    };
    const count = value => {
        if (value == null) return '';
        if (Number.isSafeInteger(value) && value >= 0) return value;
        throw Error('Invalid engagement count. Check the dataset before updating the sheet.');
    };
    if (!Array.isArray(items) || !items.length) throw Error('No rows to sync.');
    return items.map(({json:r},index) => {
        if (!r || r.error || r.errorCode || r.partial || typeof r.postId !== 'string' ||
            !/^(?:urn:li:activity:)?\d+$/.test(r.postId) ||
            typeof r.postUrl !== 'string' || !/^https:\/\/(?:[a-z0-9-]+\.)*linkedin\.com\/(?:posts|feed\/update)\//i.test(r.postUrl) ||
            typeof r.scrapedAt !== 'string' || !Number.isFinite(Date.parse(r.scrapedAt)))
            throw Error('Check post data at row ' + (index+1) + '. No updates sent.');
        // Keep 19-digit IDs out of spreadsheet numeric conversion.
        const postKey = 'li:' + r.postId.replace(/^urn:li:activity:/,'');
        if (seen.has(postKey)) throw Error('Duplicate post ID. Review the export before updating the sheet.');
        seen.add(postKey);
        return { json: {postKey, companyName:safe(r.companyName), postUrl:r.postUrl, text:safe(r.text),
            reactions:count(r.reactions), comments:count(r.comments), scrapedAt:new Date(r.scrapedAt).toISOString()},
            pairedItem:{item:index} };
    });
}

export function linkedInSheet() {
    const recipe = QUICKSTARTS.find(r=>r.actor==='linkedin-company-posts-scraper');
    const flow = n8nStarter(recipe);
    flow.name = 'Track LinkedIn company posts in Google Sheets';
    const http = flow.nodes[1];
    http.parameters.url += '?maxTotalChargeUsd=0.10';
    http.retryOnFail = false;
    const prepare = {id:'validate-posts',name:'Check posts and preserve IDs',type:'n8n-nodes-base.code',typeVersion:2,
        position:[720,300],parameters:{mode:'runOnceForAllItems',jsCode:'return ('+sheetRows.toString()+')($input.all());'}};
    const sheet = {id:'sync-sheet',name:'Update by postKey',type:'n8n-nodes-base.googleSheets',typeVersion:4.5,
        position:[960,300],parameters:{operation:'appendOrUpdate',
            documentId:{__rl:true,mode:'list',value:''},sheetName:{__rl:true,mode:'list',value:''},
            columns:{mappingMode:'autoMapInputData',value:{},matchingColumns:['postKey'],schema:columns.map(id=>({
                id,displayName:id,required:false,defaultMatch:id==='postKey',display:true,type:'string',canBeUsedToMatch:true
            }))},options:{cellFormat:'RAW'}}};
    for (const [from,to] of [[http,prepare],[prepare,sheet]]) {
        flow.connections[from.name]={main:[[{node:to.name,type:'main',index:0}]]};
    }
    flow.nodes.push(prepare,sheet,{id:'setup',name:'Before running',type:'n8n-nodes-base.stickyNote',typeVersion:1,
        position:[240,-20],parameters:{width:940,height:270,content:[
            '## Use a new, dedicated sheet',
            '1. Put these headers in row 1, one per column: '+columns.join(', ')+'.',
            '2. Connect Google Sheets, choose the file and tab, then confirm Append or Update Row matches postKey. Keep raw values.',
            '3. Select your Apify Header Auth credential on the HTTP node and replace the example company in its JSON body.',
            '4. Review pricing before clicking Execute. Each run can incur Actor charges. The request sets maxTotalChargeUsd to 0.10. A timeout can leave the run active. Check Apify before retrying.',
            'This manual workflow updates existing rows. It never removes missing posts. Run one sync at a time.'
        ].join('\n\n')}});
    return flow;
}

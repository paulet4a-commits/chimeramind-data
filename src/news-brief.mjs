import { examples, topicBrief } from '../public/assets/topic-brief.mjs';

export const newsInput = {
    queries: ['electric vehicles', 'battery recycling', 'battery research'],
    topics: [], language: 'en', country: 'US', timeRange: '1d',
    maxItems: 20, maxItemsPerQuery: 10, splitByDate: false, resolvePublisherUrls: false,
    includeMatchedQueries: true, monitorStoreName: 'ev-brief-example'
};

export function newsBriefWorkflow() {
    const overview = `### How it works
Build a plain-text briefing for a research desk following overlapping news searches. Run manually. Each Google News feed ID appears once, with the labels of all matching searches observed in this batch. Different articles about the same event can have different IDs. Read the final node's text, topics and articles. Nothing is emailed.

### Setup
Leave liveMode off for the fictional example. Its three articles have six matches. The example links are search pages. The preview path has no network calls. If your editor requires credentials before testing, use the browser preview instead.

For a paid run, connect an Apify Header Auth credential in the HTTP node. Edit its queries and choose a unique monitorStoreName. Keep includeMatchedQueries on. Only then enable liveMode. Each start can cost money, even with zero rows. Inspect Apify before retrying a timeout.

### Customization
Reuse the same monitor name to skip articles in its saved history. Change it for each new watchlist. The example caps results at 20 per run and 10 per query. Check the Actor's OUTPUT, COVERAGE and ERRORS for gaps. A missing article or an empty response does not prove there was no news. Use the original dataset if a later step fails.`;
    const note = (id,name,x,y,width,height,content,color=7) => ({
        id,name,type:'n8n-nodes-base.stickyNote',typeVersion:1,position:[x,y],parameters:{content,width,height,color}
    });
    const run = (id,name,type,typeVersion,x,y,parameters) => ({
        id,name,type:'n8n-nodes-base.'+type,typeVersion,position:[x,y],parameters
    });
    const start = run('start','Start a briefing','manualTrigger',1,0,0,{});
    const mode = run('mode','Choose example or live','set',3.4,205,0,{
        assignments:{assignments:[{id:'mode-value',name:'liveMode',type:'boolean',value:false}]},options:{}
    });
    const gate = run('gate','Use paid news search?','if',2.2,415,0,{
        conditions:{options:{caseSensitive:true,leftValue:'',typeValidation:'strict',version:2},
            conditions:[{id:'paid-check',leftValue:'={{ $json.liveMode === true }}',rightValue:'',
                operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'},options:{}
    });
    const live = run('live','Fetch matching articles','httpRequest',4.2,680,-95,{
        method:'POST',url:'https://api.apify.com/v2/acts/webdatatools~google-news-scraper/run-sync-get-dataset-items',
        authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',
        sendQuery:true,queryParameters:{parameters:[{name:'maxTotalChargeUsd',value:'0.02'}]},
        sendBody:true,specifyBody:'json',jsonBody:JSON.stringify(newsInput,null,2),options:{timeout:305000}
    });
    live.alwaysOutputData = true;
    live.retryOnFail = false;
    const sample = run('sample','Load three fictional articles','code',2,680,120,{
        mode:'runOnceForAllItems',jsCode:`return ${JSON.stringify(examples,null,2)}.map(json => ({json,pairedItem:{item:0}}));`
    });
    const report = run('report','Count matches and build one brief','code',2,965,0,{
        mode:'runOnceForAllItems',jsCode:`${topicBrief.toString()}
const rows = $input.all().map(item => item.json);
if (rows.length === 1 && Object.keys(rows[0]).length === 0) rows.length = 0;
return [{json:topicBrief(rows)}];`
    });
    const to = node => [{node:node.name,type:'main',index:0}];
    return {
        name:'Turn overlapping Google News searches into one tagged briefing with Apify',
        nodes:[
            note('overview','Overview',-665,-330,550,750,overview,1),
            note('setup','Mode',-65,-275,640,610,'## Choose a mode\nStart with the example. Enabling liveMode sends the configured queries to a paid Actor.'),
            note('inputs','Sources',600,-275,280,610,'## Get the articles\nUse one monitor per watchlist. The lower path uses fictional data.'),
            note('result','Briefing',905,-275,305,610,'## Read the result\nCount distinct article IDs separately from search matches. Use text as plain text, never raw HTML.'),
            start,mode,gate,live,sample,report
        ],
        connections:{
            [start.name]:{main:[to(mode)]},[mode.name]:{main:[to(gate)]},[gate.name]:{main:[to(live),to(sample)]},
            [live.name]:{main:[to(report)]},[sample.name]:{main:[to(report)]}
        },active:false,settings:{executionOrder:'v1'},pinData:{},tags:[]
    };
}

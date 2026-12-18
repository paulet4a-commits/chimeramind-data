import { createHash } from 'node:crypto';
// The labels describe the archived extracts. Keep them separate from today's starter input.
import { esc } from './render.mjs';
import { sampleStatus } from './freshness.mjs';
import { estimate, usd } from '../public/assets/event-budget.mjs';

const count = (a, key) => new Set(a.map(r => r[key]).filter(Boolean)).size;
const total = (a, key) => a.reduce((n, r) => n + r[key], 0);
const yes = b => typeof b === 'boolean' ? (b ? 'Yes' : 'No') : null;
export const notes = {
    'google-search-scraper': {
        reviewed:'d1832a3ced8462fd4dcd8f0e5be031fc74dee277458d2b157db0e461fd092f9a',
        label:'Google Search', title:'Google Search Scraper for organic rankings',
        intro:'Build a ranking sheet without losing positions when a result has no link. Check the organic count separately from the URLs you can visit.',
        facts:([r]) => [['Reported listings',r.organicCount],['Rows in preview',r.organicResults.length],['With a URL',r.organicResults.filter(x=>x.url).length]],
        question:'Why does the URL count differ from the ranking count?',
        finding:'The saved US search for “apify web scraping” includes a third position with no destination URL. Dropping it and renumbering the rest would change the ranking history.',
        action:'Keep the original position in your rank sheet. Export a second list containing only rows with a URL for crawling. Compare the same device, country and language on the next run.',
        caution:'One accepted search page can contain several organic listings. Use the number of billable pages for the estimate.',
        unit:'accepted search pages', next:'seo-page-audit'
    },
    'seo-page-audit': {
        reviewed:'a013878108b31a16c05603e60717cb1cd1216da4bb75223717beaa6b8abe4541',
        label:'On-page SEO',title:'On-page SEO audit for indexability checks',
        intro:'Check whether a page returns a usable response, points to its own canonical URL and permits indexing before you investigate a drop in search traffic.',
        facts:([r])=>[['HTTP status',r.statusCode],['Canonical match',yes(r.canonicalMatches)],['Indexable in test',yes(r.isIndexable)]],
        question:'Can a page pass these checks and still disappear from search?',
        finding:'The captured page returned 200 and passed the canonical and indexability checks. These signals tell you what a crawler could read. Only a search engine can confirm inclusion in its index.',
        action:'Inspect the final URL in Search Console. Compare the last crawl date with your edit date. If Google chose a different canonical, inspect that URL before rewriting either page.',
        caution:'Leave link checking off for an initial page audit. A successful page fetch cannot establish that every outbound link works.',
        unit:'audit results',next:'google-search-scraper'
    },
    'website-to-markdown': {
        reviewed:'f224b33c7e2dd0c9be5dec3d81d5f4ebb2f73d9afd0f88925f784181666be20d',
        label:'Website to Markdown', title:'Website to Markdown for updating a RAG index',
        intro:'Decide which documentation pages to reprocess. Compare successful exports by final URL and content hash before sending text to an embedding service.',
        facts:a=>[['Saved pages',a.length],['Distinct hashes',count(a,'contentHash')],['Words in extract',total(a,'wordCount')]],
        question:'Which documents should go back into the index?',
        finding:'The saved documentation pages have separate content hashes. Their word counts describe the extracted text. They cannot tell you which pages changed without a previous export.',
        action:'Keep finalUrl, contentHash and the capture date. On the next complete crawl, skip unchanged hashes for the same URL. Review changed headings before replacing existing chunks.',
        caution:'A page missing from a partial crawl is a reason to retry. Keep its existing index entry until you confirm removal.',
        unit:'page results',next:'tech-stack-detector'
    },
    'tiktok-profile-scraper': {
        reviewed:'19780f7b8a7d17971d26e0937cc968f94c84610567ca95261cafaca35cf69bd8',
        label:'TikTok profiles',title:'TikTok Profile Scraper for creator comparisons',
        intro:'Compare public profiles without treating a new username as a new creator. Keep the account ID with each snapshot before calculating follower growth.',
        facts:a=>[['Unique IDs',count(a,'userId')],['Verified profiles',a.filter(x=>x.verified===true).length],['Video counts',a.map(r=>r.videos).join(' / ')]],
        question:'Can you compare the two accounts by total likes?',
        finding:'The two profiles have very different numbers of published videos. Lifetime likes alone reward a longer posting history and say little about recent engagement.',
        action:'Save userId as text so a spreadsheet keeps every digit. Match the same account on two dates, then calculate changes in followers and videos separately.',
        caution:'A profile snapshot does not measure views or engagement on individual posts. Keep inaccessible accounts out of growth calculations.',
        unit:'profiles',next:'youtube-transcript-scraper'
    },
    'youtube-transcript-scraper': {
        reviewed:'fbf99095fba1acd875dd94886b8503ce73ea20a5b766f7eaddba1e79c3858153',
        label:'YouTube transcripts',title:'YouTube Transcript Scraper for timestamped captions',
        intro:'Check language, caption source and cue timing before using a video transcript for chapter links, search or research notes.',
        facts:([r])=>[['Language',r.language],['Caption segments',r.segmentCount],['Auto-generated',yes(r.isAutoGenerated)]],
        question:'Should you export the whole transcript or individual cues?',
        finding:'The English caption track in this recording contains several timed segments for one video. A single text field is enough for search, but it loses the boundaries needed for a deep link.',
        action:'Keep videoId, language and segment start together. For a chapter link, round the start down to whole seconds and check the linked moment in the player.',
        caution:'Check the language actually returned before merging captions. A missing track gives you no evidence about what the speaker said.',
        unit:'videos',next:'tiktok-profile-scraper'
    },
    'google-maps-scraper': {
        reviewed:'709d1d4ea7f88d9f5a36c5902b6a4a5b264611a7f3a535de09233069e961835a',
        label:'Google Maps',title:'Google Maps Scraper for deduplicated place lists',
        intro:'Combine overlapping local searches without counting a business twice. Check place identifiers and website coverage before exporting a shortlist.',
        facts:a=>[['Place IDs',count(a,'placeId')],['With a website',a.filter(r=>r.website).length],['Review counts',a.map(r=>r.reviewsCount).join(' / ')]],
        question:'Is the highest rating also the most reviewed place?',
        finding:'In this extract the 4.9-star result has 437 reviews. The 4.5-star result has 883. Sorting by rating alone would hide that difference.',
        action:'Merge overlapping searches by placeId. Keep separate branches even when they share a domain. For a website audit, group by hostname only after saving the branch list.',
        caution:'Search results are a sample of visible places. Changing the search area or language can change the list.',
        unit:'places',next:'tech-stack-detector'
    },
    'tech-stack-detector': {
        reviewed:'041171d23fd9938ae91fe45a33d4ece0b8b037c4c6f0a992e5c622c90ec963b5',
        label:'Website technology',title:'Website technology lookup for multi-page checks',
        intro:'Check which technologies a public website exposes. Review the pages sampled before deciding that a framework or analytics tool has been removed.',
        facts:([r])=>[['Pages checked',r.pagesCrawled],['Technologies',r.technologyCount],['Framework',r.frameworks.join(', ')]],
        question:'What can a technology fingerprint establish?',
        finding:'The captured pages exposed Next.js alongside other technology signals. A detected framework identifies a visible part of the site. It does not prove that every section uses the same stack.',
        action:'Repeat the check against the same set of routes. Investigate a missing tag on a product page and a content page before reporting a migration.',
        caution:'A consent screen or a route that did not load can hide client-side tags. Compare pagesCrawled before comparing technology lists.',
        unit:'domain results',next:'website-to-markdown'
    },
    'hiring-signals': {
        reviewed:'154174b381c76fdd9e5920c99597ca56be9f9ca3964e26ea793b1fd771385ebe',
        label:'Hiring signals',title:'Company hiring signals from public job boards',
        intro:'Separate open roles from recent hiring activity. Compare company summaries before downloading individual jobs for a shortlist.',
        facts:a=>[['Boards represented',count(a,'ats')],['Open roles',total(a,'totalJobs')],['Posted in 30 days',total(a,'jobsPostedLast30Days')]],
        question:'How many roles are actually new?',
        finding:'The Ashby board in this capture had 11 openings, but only two were marked as posted within the preceding 30 days. Open roles and recent postings answer different questions.',
        action:'Use company summaries for the first pass. Switch to job rows to inspect individual roles and compare stable job IDs on subsequent runs. The catalog input below requests job rows.',
        caution:'Count billed results for the selected output mode. A company summary can describe many jobs in one row.',
        unit:'output results',next:'linkedin-jobs-scraper'
    },
    'linkedin-jobs-scraper': {
        reviewed:'dd67540649bce6c6cb46d740c0afe1765f1c3892c20638b2cb3505cf9d488d15',
        label:'LinkedIn jobs',title:'LinkedIn Jobs Scraper for daily vacancy tracking',
        intro:'Identify new vacancies across repeated searches. Keep the job ID and first observation date so a changing relative date does not create another listing.',
        facts:a=>[['Job IDs',count(a,'jobId')],['Salary supplied',a.filter(r=>r.salary!=null).length],['Easy Apply',a.filter(r=>r.easyApply===true).length]],
        question:'How should a missing salary affect a shortlist?',
        finding:'None of the saved job rows includes a salary. Entering zero for those rows would distort an average and could exclude roles that meet a pay threshold.',
        action:'Keep salary blank and add a separate review flag. Match jobId as text on the next export and update the existing record when only postedText changes.',
        caution:'Keep the same keywords, location and search depth. A role falling outside the result window does not establish that it closed.',
        unit:'jobs',next:'hiring-signals'
    },
    'zillow-scraper': {
        reviewed:'8176d32a16022b18b0bfd932e5d4c3a2c2d341759721ad0eb5828c90e8d476b5',
        label:'Zillow listings',title:'Zillow Scraper for comparing sold home records',
        intro:'Check property type and sale status before comparing prices. Use living area to calculate a consistent price per square foot for each record.',
        facts:a=>[['Sold records',a.filter(r=>r.status==='SOLD').length],['Home types',count(a,'homeType')],['First sale per sq ft','$'+Math.round(a[0].soldPrice/a[0].livingArea)]],
        question:'Which properties belong in the same comparison?',
        finding:'Two rows are single-family homes and one is a multi-family property. The first sale records $2,660,000 across 3,580 square feet. Mixing home types would make the comparison harder to interpret.',
        action:'Filter by homeType and sale date. Use soldPrice divided by positive livingArea. Leave the ratio empty when either field is missing. Store zpid as text to match later exports.',
        caution:'The saved rows are sold records. The editable catalog input can use a different listing filter. Confirm the status before you run it.',
        unit:'homes',next:'google-maps-scraper'
    }
};

export const edited = '2026-12-18';

export function reviewedFacts(slug, sample) {
    const note = notes[slug];
    if (!note || !['recorded','archived'].includes(sampleStatus(sample).status)) return null;
    if (createHash('sha256').update(JSON.stringify(sample)).digest('hex') !== note.reviewed) return null;
    const facts = note.facts(sample.items);
    if (facts.some(([,v]) => v == null || v === '' || (typeof v === 'number' && !Number.isFinite(v)))) {
        throw Error('Incomplete example for '+slug);
    }
    return facts;
}

function factList(facts) {
    return `<dl class="field-facts">${facts.map(([label,value])=>
        `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

export function eventBudget(a) {
    const note = notes[a.name];
    const events = [{label: note.unit, rate:a.price.tiers.FREE, quantity:100},
        ...(a.extraRates??[]).map(e=>({
            label:e.id==='apify-actor-start'?'Actor Start events':e.label,
            rate:e.rates.flat??e.rates.FREE, quantity:e.id==='apify-actor-start'?1:0
        }))];
    const value = estimate(events.map(e=>e.rate),events.map(e=>e.quantity));
    if (value == null) return '';
    const start = a.extraRates?.some(e=>e.id==='apify-actor-start');
    const formula = events.map(e=>esc(e.quantity+' × '+usd(e.rate)+' for '+e.label)).join(' + ');
    return `<section class="budget-box" data-event-budget aria-label="Estimate Apify event fees">
    <div class="kicker">Free plan rates · USD</div>
    <h2>Estimate your event fees</h2>
    <p>${esc(note.caution)}</p>
    <p class="fee-example">Example for ${formula} = ${usd(value)}.</p>
    <div hidden data-counts><div class="budget-inputs">${events.map((e,i)=>
        `<label>${esc(e.label)} <span>${usd(e.rate)} each</span><input id="qty-${i}" type="number" inputmode="numeric" required min="${e.label==='Actor Start events'?1:0}" max="1000000" step="1" data-rate="${e.rate}" value="${e.quantity}"></label>`
    ).join('')}</div><p>Estimated event fees <output aria-live="polite" for="${events.map((_,i)=>'qty-'+i).join(' ')}">${usd(value)}</output></p></div>
    <p class="fine">${start?'Enter the number of start events, which depends on memory. A run can incur several, even with no results.':'Only the displayed events are included. Check start charges separately.'} This estimate runs locally. Confirm current terms and set a spending limit in Apify.</p>
    </section><script type="module" src="/assets/event-budget.mjs"></script>`;
}

export function lesson(a,sample) {
    const n=notes[a.name], facts=reviewedFacts(a.name,sample);
    if (!facts) return '';
    return `<section class="field-note" aria-label="Reading the saved output">
    <p class="kicker">Recorded output · ${esc(sample.finishedAt.slice(0,10))} UTC</p>
    <h2>${esc(n.question)}</h2>
    ${factList(facts)}
    <p>${esc(n.finding)}</p><p>${esc(n.action)}</p>
    <p class="fine">This is a dated extract. The editable input below is a separate example.</p>
    </section>`;
}

export function homeExamples(active, sampleOf) {
    const cases=Object.entries(notes).filter(([slug])=>active[slug]);
    return `<section class="block" id="examples">
        <div class="block-head"><h2>Explore real output</h2><p>Saved examples and editable event costs. No account needed to preview.</p></div>
        <div class="example-list">${cases.map(([slug,n])=>{
            const sample=sampleOf(slug),facts=reviewedFacts(slug,sample);
            return `<a class="case-link" href="/tools/${slug}/">
            <span class="kicker">${esc(n.label)}</span><h3>${esc(n.question)}</h3>
            ${facts?`<span class="case-value">${esc(facts[0][0])} · ${esc(facts[0][1])} <small>${esc(sample.finishedAt.slice(0,10))}</small></span>`:'<span>Review input and pricing</span>'}</a>`;
        }).join('')}</div></section>`;
}

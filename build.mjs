// Builds dist/: home, guides, one landing per locked tool, workflows, sitemap, robots, CNAME.
// Inputs: content/guides/*.md (authored), data/actors.json + data/samples/*.json (from fetch-data.mjs).
// Usage: node build.mjs
import { notes, edited, lesson, eventBudget, homeExamples } from './src/field-notes.mjs';
import fs from 'node:fs';
import path from 'node:path';

import { page, SITE } from './src/layout.mjs';
import { esc, money, parseFrontmatter, renderGuide, sampleBlock, pricingTable, codeTabs } from './src/render.mjs';
import { WORKFLOWS, relatedActors, attributedUrl } from './src/growth.mjs';
import { validateData, hash } from './src/quality.mjs';
import { QUICKSTARTS, n8nStarter } from './src/quickstarts.mjs';
import { newsInput, newsBriefWorkflow } from './src/news-brief.mjs';
import { newsMonitor } from './src/news-monitor.mjs';
import { watchInputs } from './public/assets/news-monitor.mjs';
import { comparisonFrame } from './src/export-comparison.mjs';
import { firstRun, serpIntro } from './src/first-run.mjs';
import { linkedInSheet, columns as postColumns } from './src/linkedin-sheet.mjs';
import { distributionManifest } from './src/distribution.mjs';
import { agentAccess, agentIndex } from './src/agent-access.mjs';

const here = import.meta.dirname;
const dist = path.join(here, 'dist');
validateData(here, { release: process.argv.includes('--release') });
const actors = JSON.parse(fs.readFileSync(path.join(here, 'data', 'actors.json'), 'utf8'));
// Use local artwork only while the public Store has no image for this tool.
for (const [slug, actor] of Object.entries(actors)) {
    if (!actor.icon && fs.existsSync(path.join(here, 'public/assets/actor-icons', slug + '.png'))) {
        actor.icon = '/assets/actor-icons/' + slug + '.png';
    }
}
// Search phrases Google already shows a tool page for (Search Console); they lead the title and get a short "searched as" note.
const intents = JSON.parse(fs.readFileSync(path.join(here, 'data', 'search-intents.json'), 'utf8'));
const renderedPages = [];
const sampleOf = (name) => {
    const f = path.join(here, 'data', 'samples', `${name}.json`);
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
};
const write = (rel, html) => {
    const f = path.join(dist, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, html);
    if (rel.endsWith('.html') && rel !== '404.html') renderedPages.push({ file: rel, url: `${SITE.origin}/${rel === 'index.html' ? '' : rel.replace(/index\.html$/, '')}`, sha256: hash(html) });
};
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(here, 'public'), dist, { recursive: true });
fs.copyFileSync(path.join(here, 'src/freshness.mjs'), path.join(dist, 'assets/freshness.mjs'));

// Keep market data available while leading with focused extraction workflows.
const MARKET = new Set(['market-quotes', 'yahoo-finance-scraper', 'polymarket-scraper', 'stocktwits-scraper', 'economic-calendar-scraper', 'dexscreener-scraper', 'crypto-fear-greed-index']);
const CAT_LABEL = { AI: 'AI & LLM data', LEAD_GENERATION: 'Leads & company data', SEO_TOOLS: 'SEO & site audits', JOBS: 'Jobs', SOCIAL_MEDIA: 'Social media', VIDEOS: 'Video', ECOMMERCE: 'E-commerce', REAL_ESTATE: 'Real estate', TRAVEL: 'Travel', DEVELOPER_TOOLS: 'Developer tools', NEWS: 'News', BUSINESS: 'Business', MARKETING: 'Marketing', OPEN_SOURCE: 'Open source', AUTOMATION: 'Automation', OTHER: 'Other' };

// ---- guides
const guides = [];
for (const f of fs.readdirSync(path.join(here, 'content', 'guides')).filter((x) => x.endsWith('.md'))) {
    const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(here, 'content', 'guides', f), 'utf8'));
    if (meta.draft === 'true') continue;
    const slug = f.replace(/\.md$/, '');
    const actor = actors[meta.actor];
    if (!actor) {
        throw new Error(`Missing guide Actor: ${slug}: ${meta.actor}`);
    }
    guides.push({ slug, meta, body, actor });
}
const guideFor = Object.fromEntries(guides.map((g) => [g.meta.actor, g]));
const growthLinks = (a) => `<section class="block"><h2>Related tools</h2><ul>${relatedActors(a, actors).map(x => `<li><a href="/tools/${x.name}/">${esc(x.title)}</a></li>`).join('')}</ul><h2>Workflows</h2><ul>${WORKFLOWS.filter(w => w.actors.includes(a.name)).map(w => `<li><a href="/workflows/${w.slug}/">${esc(w.title)}</a></li>`).join('')}<li><a href="/workflows/">Explore Lead, RAG, SEO and Hiring workflows</a></li></ul></section>`;

for (const g of guides) {
    const { html, faq, toc } = renderGuide(g.body, g.actor, sampleOf(g.actor.name), { page: `/guides/${g.slug}/`, placement: 'guide_cta' });
    const url = `${SITE.origin}/guides/${g.slug}/`;
    const updated = g.meta.updated ?? new Date().toISOString().slice(0, 10);
    const jsonLd = [
        { '@context': 'https://schema.org', '@type': 'TechArticle', headline: g.meta.title, description: g.meta.description, dateModified: updated, author: { '@type': 'Organization', name: SITE.name, url: SITE.origin }, mainEntityOfPage: url },
        { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: g.actor.title, applicationCategory: 'DeveloperApplication', operatingSystem: 'Web, API', url: g.actor.url, offers: g.actor.price ? { '@type': 'Offer', price: (g.actor.price.usd * 1000).toFixed(2), priceCurrency: 'USD', description: `per 1,000 ${g.actor.price.unit}s` } : undefined },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Guides', item: `${SITE.origin}/guides/` }, { '@type': 'ListItem', position: 2, name: g.meta.title, item: url }] },
    ];
    if (faq.length) jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) });
    const a = g.actor;
    const spec = `<aside class="spec"><div class="spec-card">
<div class="row">${a.icon ? `<img src="${esc(a.icon)}" alt="" width="44" height="44">` : ''}<h4>${esc(a.title)}</h4></div>
<dl><dt>Primary event rate</dt><dd>${a.price ? `${money(a.price.usd)} / 1k ${esc(a.price.unit)}s` : '—'}</dd><dt>Billing</dt><dd>Event rates; additional fees may apply</dd><dt>Output</dt><dd>JSON · CSV · Excel</dd><dt>Access</dt><dd>API · MCP · no-code</dd></dl>
<a class="btn" href="${esc(attributedUrl(a, { page: `/guides/${g.slug}/`, placement: 'spec' }))}">View pricing and input on Apify</a><p><a href="/tools/${a.name}/">Tool details</a></p></div>
${toc.length > 2 ? `<nav class="toc"><b>On this page</b><ol>${toc.map((t) => `<li><a href="#${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}">${esc(t)}</a></li>`).join('')}</ol></nav>` : ''}
</aside>`;
    const body = `<div class="wrap"><div class="crumbs"><a href="/">Home</a> / <a href="/guides/">Guides</a> / ${esc(g.meta.short ?? a.title)}</div>
<div class="guide"><div><header><div class="kicker">${esc(g.meta.kicker ?? 'Guide')}</div><h1>${esc(g.meta.h1 ?? g.meta.title)}</h1><p class="lede">${esc(g.meta.description)}</p>
<div class="byline"><span>Updated ${esc(updated)}</span><span>Catalog prices and dated sample snapshots from Apify</span></div></header>
<article class="prose">${html}</article>${growthLinks(a)}</div>${spec}</div></div>`;
    write(`guides/${g.slug}/index.html`, page({ path: `/guides/${g.slug}/`, title: `${g.meta.title} | ${SITE.name}`, description: g.meta.description, body, actors, jsonLd, ogType: 'article', nav: 'guides' }));
}

// ---- cards
const card = (a, i = 0, preferGuide = false) => {
    const g = guideFor[a.name];
    const href = preferGuide === true && g ? `/guides/${g.slug}/` : `/tools/${a.name}/`;
    return `<a class="card reveal" style="animation-delay:${Math.min(i, 12) * 40}ms" href="${esc(href)}"><div class="row">${a.icon ? `<img src="${esc(a.icon)}" alt="" loading="lazy" width="38" height="38">` : ''}<h3>${esc(a.title)}</h3></div><p>${esc((a.description ?? '').slice(0, 150))}${(a.description ?? '').length > 150 ? '…' : ''}</p><div class="meta"><span class="price">${a.price ? `${money(a.price.usd)}/1k` : ''}</span><span>${preferGuide === true && g ? 'Read guide →' : 'Tool details →'}</span></div></a>`;
};
const all = Object.values(actors).sort((x, y) => y.runs - x.runs);
const active = Object.fromEntries(all.filter(a => !a.deprecated).map(a => [a.name,a]));
const market = all.filter((a) => MARKET.has(a.name));


// ---- home
const startCards = QUICKSTARTS.map(r => `<a class="card" href="/start/${r.slug}/"><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><div class="meta"><span>Small input · output checks</span><span>Get started →</span></div></a>`).join('');
const home = `<div class="wrap"><section class="hero desk-hero"><div><div class="kicker">ChimeraMiND · Data desk</div>
<h1>See what a scraper <em>actually returns</em></h1>
<p class="lede">Inspect saved results, check the fields you need and estimate Apify fees before your first run. Browse ${Object.keys(active).length} tools for search, jobs, social media and websites.</p>
<p class="cta-row"><a class="btn" href="#examples">Explore real examples ↓</a> <a href="/tools/">Browse all tools</a></p></div>
<aside class="desk-feature"><div class="kicker">Free browser tools</div><h2>What changed between two exports?</h2>
<p>Compare files on your device. Choose the field you want to track.</p>
<a href="/start/lazada-price-tracker/#compare">Lazada prices <span>by item ID →</span></a>
<a href="/start/linkedin-company-posts/#compare">LinkedIn reactions <span>by post ID →</span></a>
<a href="/start/website-to-markdown/#compare">Markdown changes <span>by URL →</span></a>
</aside></section>
${homeExamples(active, sampleOf)}
<section class="block" id="start"><div class="block-head"><h2>Get your first useful result</h2><p>Ready-to-copy input, limits and a checklist before you scale.</p></div><div class="grid">${startCards}</div></section>
<section class="block" id="market-data"><div class="block-head"><h2>Market data</h2><p>Stocks, crypto and FX — public sources, no API key.</p></div><div class="grid">${market.map(card).join('')}</div></section>
<section class="block"><div class="block-head"><h2>Guides</h2><p>Step-by-step, with dated output and catalog pricing.</p></div><div class="grid">${guides.map((g, i) => card(g.actor, i, true)).join('')}</div></section>
<section class="block"><div class="block-head"><h2>Most used tools</h2><p><a href="/tools/">See all ${Object.keys(active).length} →</a></p></div><div class="grid">${Object.values(active).slice(0, 9).map(card).join('')}</div></section></div>`;
write('index.html', page({ path: '/', hasExamples:true, title: `Web scraping examples and Apify costs | ${SITE.name}`, description: 'Inspect recorded scraper output and estimate event fees. Compare two exports locally for changes to Lazada prices, LinkedIn posts or website content.', body: home, actors, jsonLd: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.origin }] }));

// Intent-specific pages provide a stable path for acquisition measurement.
write('templates/google-news-brief.n8n.json', JSON.stringify(newsBriefWorkflow(), null, 2) + '\n');
write('templates/google-news-topics.json', JSON.stringify(newsInput, null, 2) + '\n');
write('templates/linkedin-posts-to-sheets.n8n.json', JSON.stringify(linkedInSheet(), null, 2) + '\n');
write('templates/linkedin-posts-headers.csv', postColumns.join(',') + '\r\n');
for (const r of QUICKSTARTS) {
    const a = actors[r.actor];
    if (!a) throw new Error(`Missing starter Actor: ${r.actor}`);
    const route = `/start/${r.slug}/`;
    write(`templates/${r.slug}.input.json`, JSON.stringify(r.input, null, 2) + '\n');
    write(`templates/${r.slug}.n8n.json`, JSON.stringify(n8nStarter(r), null, 2) + '\n');
    const destination = attributedUrl(a, { page: route, placement: 'starter', campaign: r.campaign ?? 'flagship_20261023' });
    write(`start/${r.slug}/index.html`, page({ path: route, title: `${r.title} | ${SITE.name}`, description: r.description, actors,
        body: `<main class="wrap"><div class="crumbs"><a href="/">Home</a> / Get started</div><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">Small first run</div><h1>${esc(r.title)}</h1><p class="lede">${esc(r.description)}</p></div></section><article class="prose">
${r.key ? '<p><a href="#compare">Already have two exports? Compare them locally ↓</a></p>' : ''}
${r.actor === 'linkedin-company-posts-scraper' ? '<p><a href="/guides/linkedin-company-posts/#set-up-the-google-sheets-workflow">Update a Google Sheet with n8n</a> · Get the workflow and sheet headers.</p>' : ''}
<h2>1. Copy the starter input</h2><p>Use this bounded input for your first run. It is a recipe, not recorded output. <a href="/templates/${r.slug}.input.json" download>Download input JSON</a></p><pre id="starter-input"><code>${esc(JSON.stringify(r.input, null, 2))}</code></pre><p><button class="btn" type="button" data-copy-input hidden>Copy input JSON</button> <span data-copy-status role="status"></span></p>
<h2>2. Open the Actor and review your budget</h2><p>Open the Actor, switch Input to JSON and paste the input above. Review the Pricing tab and set Maximum cost per run before you start. The link does not start a paid run.</p><p class="cta-row"><a class="btn" href="${esc(destination)}">Open ${esc(a.title)} →</a></p>
<h2>3. Check the result before exporting</h2><p>${esc(r.check)}</p><p>Export the successful dataset as JSON, CSV or Excel. <a href="/guides/${r.guide}/">Read the full guide</a> for field meanings and the next step.</p>
<h2>Know the limits</h2><p>${esc(r.limit)}</p>
${r.key ? comparisonFrame(r.key) : ''}
${r.key ? '' : `<h2>Check exported JSON on your computer</h2><p><a href="/templates/check-results.mjs" download>Download the local result checker</a>. It requires Node.js 20 or newer, has no dependencies and makes no network requests. Export a JSON array from Apify and keep the file on your computer.</p><pre><code>${r.actor === 'css-selector-extractor' ? 'node check-results.mjs css current.json title' : 'node check-results.mjs youtube current.json'}</code></pre><p>${r.actor === 'css-selector-extractor' ? 'Replace title with your required field names, separated by commas, such as title,price. Every required field must have a value and at least one selector match; zero is a valid value.' : 'Each row must have a channel ID, video ID, title and HTTP URL. Duplicate IDs and error rows fail the check. This checks exported fields, not the accuracy or completeness of YouTube data.'} Exit code 0 means the field checks passed; 2 means review the rows; 1 means the file or command could not be read. An empty dataset needs review.</p>`}
${r.actor === 'youtube-channel-scraper' ? '<h2>Compare with the previous successful export</h2><pre><code>node check-results.mjs youtube-diff previous.json current.json</code></pre><p>Use the same channels, tab, sort order and limits. Both snapshots must pass before comparison. The report lists newly observed IDs; it does not prove when a video was uploaded or that a missing video was deleted. Keep the previous successful file if a check fails. A bounded latest-video window can miss uploads between checks. Scheduling and notifications remain separate.</p>' : ''}
<h2>Pricing</h2>${pricingTable(a)}
<h2>Use the input in n8n</h2><p><a href="/templates/${r.slug}.n8n.json" download>Download the manual n8n starter</a>. Import it and select an HTTP Header Auth credential in the HTTP Request node: name <code>Authorization</code>, value <code>Bearer</code> followed by your Apify token. Store it in n8n credentials, never in the exported JSON.</p><p>The workflow is inactive and extracts data only. It does not schedule, compare results or send alerts. Import and a live run must be checked in your n8n installation. If the synchronous request times out, check Apify before retrying to avoid duplicate work and charges.</p>
${r.key ? `<h2>Set up a manual check in Make</h2><ol><li>Connect Apify in Make. In <strong>Run an Actor</strong>, choose <code>webdatatools/${esc(r.actor)}</code>, paste the starter JSON and select synchronous mode for this small check.</li><li>Add <strong>Get Dataset Items</strong> and map the successful run’s <code>defaultDatasetId</code> into Dataset ID. Check the budget before choosing Run once.</li><li>For a single source, use <code>${esc(r.key)}</code> to match existing rows. Compare a second successful export before turning on a schedule.</li></ol><p>Leave scheduling off while testing. A run can incur charges. See the <a href="https://apps.make.com/apify">Apify modules in Make</a>.</p>` : ''}
<h2>Need a different task?</h2><ul>${QUICKSTARTS.filter(x => x.slug !== r.slug).map(x => `<li><a href="/start/${x.slug}/">${esc(x.title)}</a></li>`).join('')}<li><a href="/guides/website-to-markdown/">Prepare website content for an LLM or RAG pipeline</a></li></ul>
</article></main><script type="module" src="/assets/starter.js"></script>` }));
}

// ---- guides index
write('guides/index.html', page({ path: '/guides/', title: `Data scraping guides | ${SITE.name}`, description: 'Practical guides to extracting market, search, company and website data — with dated output, code in Python and JavaScript, and catalog pricing.', nav: 'guides', actors, body: `<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">Guides</div><h1>How to get the data, <em>step by step</em>.</h1><p class="lede">Guides show dated sample snapshots, copy-paste code and catalog prices. Archived examples are labeled with their age.</p></div></section><section class="block"><div class="grid">${guides.map((g, i) => card(g.actor, i, true)).join('')}</div></section></div>` }));

// ---- tools catalog by category
const byCat = {};
for (const a of Object.values(active)) for (const c of (a.categories.length ? a.categories : ['OTHER']).slice(0, 1)) (byCat[c] ??= []).push(a);
const catalog = Object.entries(byCat)
    .sort((x, y) => y[1].length - x[1].length)
    .map(([c, list]) => `<section class="block"><div class="block-head"><h2>${esc(CAT_LABEL[c] ?? c)}</h2><p>${list.length} tools</p></div><div class="grid">${list.map(card).join('')}</div></section>`)
    .join('');
write('tools/index.html', page({ path: '/tools/', title: `All ${Object.keys(active).length} data tools | ${SITE.name}`, description: `Catalog of ${all.length} data extraction tools: market data, search, leads, jobs, social, real estate and AI-ready website content.`, nav: 'tools', actors, body: `<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">Catalog</div><h1>All tools</h1><p class="lede">Grouped by what they return. Cards show the primary event rate per 1,000 events from a catalog snapshot; additional charge events and start fees may apply. Check each Actor's Pricing tab for its full rates and conditions.</p><p><a href="https://paulet4a-commits.github.io/webdatatools/#catalog">Search tools by name or task →</a></p></div></section>${catalog}</div>` }));

// ---- individual tool pages and workflow pages
for (const a of all) {
    if (a.deprecated) {
        const route = '/tools/' + a.name + '/';
        write('tools/' + a.name + '/index.html', page({ path:route, actors, title:a.title + ' · Retired tool', description:'This Actor has been retired. Browse available data tools instead.', body:'<main class="wrap"><h1>Retired tool</h1><p>This Actor is deprecated. <a href="/tools/">Browse active tools</a></p></main>' }));
        continue;
    }
    const toolPath = `/tools/${a.name}/`;
    write(`inputs/${a.name}.json`, JSON.stringify(a.prefill ?? {}, null, 2) + '\n');
    const guide = guideFor[a.name];
    const asked = Array.isArray(intents[a.name]) ? intents[a.name] : [];
    const note = notes[a.name];
    const searched = a.name === 'google-search-scraper' ? serpIntro(sampleOf(a.name))
        : asked.length ? `<p class="lede">Use it as a ${asked.map(esc).join(', ')}: one call returns structured rows you can export as JSON, CSV or Excel.</p>` : '';
    const body = `<div class="wrap"><div class="crumbs"><a href="/">Home</a> / <a href="/tools/">Tools</a> / ${esc(a.title)}</div><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">${esc(CAT_LABEL[a.categories[0]] ?? 'Data tool')}</div><h1>${esc(note?.title ?? (asked[0] ? `${asked[0]} — ${a.title.split(/ [(—–:]/)[0]}` : a.title))}</h1><p class="lede">${esc(note?.intro ?? a.description)}</p>${note ? `<p class="cta-row"><a href="#fees">Estimate fees ↓</a> · <a href="#sample">View sample JSON ↓</a></p>${lesson(a,sampleOf(a.name))}` : ""}${!note || a.name==="google-search-scraper" ? searched : ""}${firstRun(a)}<p class="cta-row"><a class="btn" href="${esc(attributedUrl(a, { page: toolPath, placement: 'tool_primary' }))}">Open on Apify →</a></p>${guide ? `<p><a href="/guides/${guide.slug}/">Read the step-by-step guide</a></p>` : ''}</div></section><article class="prose">${note?`<div id="fees">${eventBudget(a)}</div>`:""}<h2>Pricing</h2>${pricingTable(a)}<h2 id="sample">Sample output</h2>${sampleBlock(sampleOf(a.name))}<h2>Call from code</h2><p>Use the existing catalog input below as a starting point. Review the tool's input form on Apify before running it.</p>${codeTabs(a)}${agentAccess(a)}${note?`<p><a href="/tools/${note.next}/">${esc(notes[note.next].title)} →</a> · <a href="/#examples">All examples</a></p>`:""}</article>${growthLinks(a)}</div>`;
    write(`tools/${a.name}/index.html`, page({ path: toolPath, hasExamples: Boolean(note), title: note ? `${note.title} | ${SITE.name}` : asked[0] ? `${asked[0]} — ${a.title.split(/ [(—–:]/)[0]} | ${SITE.name}` : `${a.title} — API, output & pricing | ${SITE.name}`, description: note ? note.intro : asked[0] ? `${asked[0]}: ${a.description}` : a.description, nav: 'tools', actors, body, jsonLd: [{ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.title, description: a.description, applicationCategory: 'DeveloperApplication', operatingSystem: 'Web, API', url: `${SITE.origin}${toolPath}`, offers: { '@type': 'Offer', price: a.price.usd, priceCurrency: 'USD', description: `Catalog price per ${a.price.unit}` } }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Tools', item: `${SITE.origin}/tools/` }, { '@type': 'ListItem', position: 2, name: a.title, item: `${SITE.origin}${toolPath}` }] }] }));
}
for (const [key, input] of Object.entries(watchInputs('acquisition', 'acquisition-watch'))) {
    write(`templates/monitor-${key}.json`, JSON.stringify(input, null, 2) + '\n');
}
for (const w of WORKFLOWS) {
    write(`workflows/${w.slug}/index.html`, page({ path: `/workflows/${w.slug}/`, title: `${w.title} — data tools & steps | ${SITE.name}`, description: w.description, nav: 'workflows', actors, body: `<div class="wrap"><div class="crumbs"><a href="/">Home</a> / <a href="/workflows/">Workflows</a></div><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">Workflow</div><h1>${esc(w.title)}</h1><p class="lede">${esc(w.description)}</p></div></section>${w.slug === 'news-monitor' ? newsMonitor(actors) : `<article class="prose"><ol>${w.actors.map(name => `<li><a href="/tools/${name}/">${esc(actors[name].title)}</a><p>${esc(actors[name].description)}</p></li>`).join('')}</ol><p>These are suggested research steps. Review each input schema and map the output fields between steps; each tool is billed separately at its listed price.</p></article>`}<section class="block"><h2>More workflows</h2><ul>${WORKFLOWS.filter(x => x.slug !== w.slug).map(x => `<li><a href="/workflows/${x.slug}/">${esc(x.title)}</a></li>`).join('')}</ul></section></div>` }));
}
write('workflows/index.html', page({ path: '/workflows/', title: `News, leads, RAG, SEO, YouTube and hiring workflows | ${SITE.name}`, description: 'Connect data tools for news monitoring, lead research, RAG knowledge pipelines, SEO audits and hiring research.', nav: 'workflows', actors, body: `<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">Workflows</div><h1>Connect tools to your research.</h1><p class="lede">Explore practical steps for news monitoring, leads, knowledge retrieval, SEO and hiring.</p></div></section><section class="block"><div class="grid">${WORKFLOWS.map(w => `<a class="card" href="/workflows/${w.slug}/"><h2>${esc(w.title)}</h2><p>${esc(w.description)}</p></a>`).join('')}</div></section></div>` }));

// ---- 404, sitemap, robots, CNAME
write('404.html', page({ path: '/404.html', title: `Not found | ${SITE.name}`, description: 'Page not found.', actors, noindex: true, body: '<div class="wrap"><section class="hero" style="grid-template-columns:1fr"><div><div class="kicker">404</div><h1>That page moved or never existed.</h1><p class="lede"><a href="/guides/">Browse the guides</a> or <a href="/tools/">all tools</a>.</p></div></section></div>' }));
// Only report an editorial date when the source provides one.
const editorialDates = new Map(guides.filter(g => /^\d{4}-\d{2}-\d{2}$/.test(g.meta.updated)).map(g => [`/guides/${g.slug}/`,g.meta.updated]));
editorialDates.set('/',edited);
editorialDates.set('/workflows/news-monitor/','2026-12-18');
for (const slug of Object.keys(notes)) if (active[slug]) editorialDates.set(`/tools/${slug}/`,edited);
const urls = renderedPages.map(p => new URL(p.url).pathname);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE.origin}${u}</loc>${editorialDates.has(u) ? `<lastmod>${editorialDates.get(u)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE.origin}/sitemap.xml\n`);
write('llms.txt', agentIndex(active, SITE.origin));
write('CNAME', 'data.chimeramind.com\n');
write('.nojekyll', '');
write('build-manifest.json', `${JSON.stringify({ builtAt: new Date().toISOString(), sourceCommit: process.env.GITHUB_SHA ?? null, pages: renderedPages }, null, 2)}\n`);
write('distribution-manifest.json', JSON.stringify(distributionManifest({ actors, guides, quickstarts: QUICKSTARTS, workflows: WORKFLOWS, origin: SITE.origin, sourceCommit: process.env.GITHUB_SHA ?? null }), null, 2) + '\n');
console.log(`built ${guides.length} guides, ${all.length} tool landings, ${WORKFLOWS.length} workflows (${urls.length} indexable pages) → dist/`);

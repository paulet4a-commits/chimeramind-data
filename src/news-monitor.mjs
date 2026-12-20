import { usd } from '../public/assets/event-budget.mjs';
import { esc, money } from './render.mjs';
import { attributedUrl } from './growth.mjs';

export function newsMonitor(actors) {
    const briefActor = actors['google-news-scraper'];
    const liveUrl = attributedUrl(briefActor, {page:'/workflows/news-monitor/', placement:'brief_open', campaign:'news_brief_20261218'});
    const data = [
        ['news', 'google-news-scraper', 'Google News', 'Up to 20 articles from the past day. Google handles the search. Publisher links are best effort.'],
        ['releases', 'press-release-monitor', 'Press releases', 'Up to 10 releases per wire from PR Newswire and GlobeNewswire. Matches the phrase in the title or summary.'],
    ];
    const cards = data.map(([key, slug, title, detail]) => {
        const actor = actors[slug];
        const url = attributedUrl(actor, { page: '/workflows/news-monitor/', placement: 'monitor_' + key });
        return `<section class="card">
            <h3>${title}</h3><p>${detail}</p>
            <p>Free plan · ${money(actor.price.tiers.FREE)} per 1,000 ${key === 'news' ? 'articles' : 'releases'} + start fees</p>
            <a id="${key}" href="/templates/monitor-${key}.json" download="monitor-${key}.json">Download ${title} input JSON</a>
            <a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Open ${title} on Apify ↗</a>
            <a href="/tools/${slug}/">View fields and pricing</a>
        </section>`;
    }).join('');
    return `<article class="prose monitor">
    <section class="card" aria-labelledby="brief-title">
        <div class="kicker">Google News · n8n</div>
        <h2 id="brief-title" style="margin:0;font-size:clamp(24px,3vw,32px)">Build a Google News brief in n8n</h2>
        <p>Three fictional articles produce six matches. One headline matches all three searches. Keep it once with every matching topic. Separate articles about the same event can have different IDs.</p>
        <div><a class="btn" download href="/templates/news-brief/offline-demo.n8n.json">Download offline n8n demo ↓</a></div>
        <p>Import the JSON into n8n and run it manually. Open the last step to see the brief. This example needs no API key and makes no network requests.</p>
        <details>
            <summary>Run the same sample with Node.js</summary>
            <p>Save <a download href="/templates/news-brief/brief.mjs">brief.mjs</a> and <a download href="/templates/news-brief/example.json">example.json</a> in the same folder. Run <code>node brief.mjs</code> with Node.js 20 or later. <a download href="/templates/news-brief/README.md">Download the guide</a>.</p>
        </details>
        <p>For live searches, <a download href="/templates/google-news-brief.n8n.json">download the full n8n workflow</a> or <a href="#combine-feeds">combine news with press releases</a>. Leave <code>liveMode</code> off for the sample. Live starts can cost money even with zero results. Nothing is sent by email.</p>
        <details open style="min-width:0">
            <summary>Preview a brief on this device</summary>
            <p role="status" id="brief-count"></p>
            <pre id="brief-text" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:18rem" tabindex="0" aria-label="Plain text briefing"></pre>
            <label>Try a Google News dataset export (JSON, up to 5 MiB)<input type="file" id="brief-input" accept="application/json,.json"></label>
            <p><a id="brief-download" hidden download="topic-brief.txt">Save brief as text</a> &nbsp; <button type="button" class="btn" id="brief-reset">Reset example</button></p>
            <p>Files stay in this browser. Matching uses the feed ID. Different IDs can refer to the same event.</p>
            <noscript>Enable JavaScript for the local preview. Both JSON downloads work without it.</noscript>
        </details>
        <details>
            <summary>Use live Google News data</summary>
            <ol>
                <li>For a manual run, download the <a href="/templates/google-news-topics.json" download>multi-topic Actor input</a> and open <a href="${esc(liveUrl)}" target="_blank" rel="noopener">Google News on Apify ↗</a>. For n8n, configure an Apify Header Auth credential in the HTTP node instead.</li>
                <li>Edit the three searches and pick a unique <code>monitorStoreName</code>. Keep <code>includeMatchedQueries</code> on. Reuse the name for the same watchlist to skip articles still in its history.</li>
                <li>Review charges before enabling live mode. The example requests up to 10 results per search and 20 in total. At the current Free plan rate, 20 saved articles cost ${usd(briefActor.price.tiers.FREE * 20)} plus start fees. A start can be billed even if no articles are saved.</li>
                <li>For the browser preview, export all dataset fields as a JSON array. Check run status and coverage before interpreting an empty result or retrying a timeout. Reopen the original dataset to recover a missed briefing.</li>
            </ol>
        </details>
    </section>
    <script type="module" src="/assets/topic-brief.mjs"></script>
    <h2 id="combine-feeds">1. Choose a topic</h2>
    <p>Use a plain keyword or company name. Each Actor gets a separate named store in your Apify account to remember what it has delivered. Use a fresh name for each new topic.</p>
    <div class="grid">
        <label>Keyword or phrase<input id="topic" value="acquisition" maxlength="100" autocomplete="off"></label>
        <label>Watchlist name<input id="watch-name" value="acquisition-watch" maxlength="50" autocomplete="off"></label>
    </div>
    <p id="input-status" role="status"></p>
    <noscript>Enable JavaScript to customize the two acquisition examples and combine the exports.</noscript>
    <h2>2. Start with one run each</h2>
    <p>Download each input, open its Actor and replace the contents of the JSON input editor with the file contents. Check current prices and set a maximum charge for each run before starting. Downloads are free. Each Actor bills separately.</p>
    <div class="grid">${cards}</div>
    <h2>3. Combine the two exports</h2>
    <p>Export all fields from each dataset as a JSON array, up to 5 MiB per file. The files stay in this browser. The CSV lists the newest entries first and keeps the wire entry when both feeds link to the same URL.</p>
    <div class="grid">
        <label>Google News JSON<input type="file" id="articles" accept=".json,application/json"></label>
        <label>Press releases JSON<input type="file" id="wires" accept=".json,application/json"></label>
    </div>
    <p id="merge-status" role="status">Choose both JSON files.</p>
    <a id="briefing" hidden download="news-briefing.csv">Download briefing CSV</a>
    <p class="fine">Matching uses the URL or a feed ID within the same Actor. Different URLs can describe the same story. Review the links before counting distinct events.</p>
    <h2>4. Keep only new results on later runs</h2>
    <p>Save each tested input as a separate task in Apify. Keep its <code>monitorStoreName</code> unchanged. For the same watchlist, each Actor skips entries it still remembers. Download and combine each pair of exports manually.</p>
    <p>Check each run’s <code>OUTPUT</code> and <code>ERRORS</code> records for feed failures. The 24-hour filter only covers available feed entries. Busy feeds can rotate faster, and the starter caps can omit matches. Review coverage and recurring costs before enabling a schedule.</p>
    </article><script type="module" src="/assets/news-monitor.mjs"></script>`;
}

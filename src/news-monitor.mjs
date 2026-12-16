import { esc, money } from './render.mjs';
import { attributedUrl } from './growth.mjs';

export function newsMonitor(actors) {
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
    <h2>1. Choose a topic</h2>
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

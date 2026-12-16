// The same function supplies the static files and the browser's custom downloads.
export function watchInputs(topic, name) {
    topic = topic.trim();
    name = name.trim();
    if (!topic || topic.length > 100 || /[\x00-\x1f]/.test(topic)) throw Error('Enter a keyword or phrase of up to 100 characters.');
    if (!/^[a-z0-9][a-z0-9-]{0,49}$/.test(name)) throw Error('Use up to 50 lowercase letters, digits or hyphens. Start with a letter or digit.');
    return {
        news: { queries: [topic], topics: [], timeRange: '1d', maxItems: 20, maxItemsPerQuery: 20,
            splitByDate: false, resolvePublisherUrls: true, monitorStoreName: name + '-news' },
        releases: { sources: ['prnewswire', 'globenewswire'], keywords: [topic], sinceHours: 24,
            maxItemsPerSource: 10, includeBody: false, monitorStoreName: name + '-releases' },
    };
}

function webUrl(value) {
    if (typeof value !== 'string') return '';
    try {
        const u = new URL(value);
        if (['http:', 'https:'].includes(u.protocol) && !u.username && !u.password) return u.href;
    } catch { /* The Google link can still be usable. */ }
    return '';
}

const clean = value => typeof value === 'string' ? value.trim() : '';
export function mergeExports(news, releases) {
    const rows = [], urls = new Set(), ids = new Set();
    let duplicates = 0, skipped = 0;
    // Keep the original wire entry when a resolved news link points to that release.
    for (const [kind, items] of [['Release', releases], ['News', news]]) {
        if (!Array.isArray(items)) throw Error('Choose JSON arrays from the two datasets.');
        for (const item of items) {
            const url = kind === 'News' ? webUrl(item?.publisherUrl) || webUrl(item?.googleUrl) : webUrl(item?.url);
            if (!url || !clean(item.title) || item.error) { skipped++; continue; }
            const id = clean(item.guid) && kind + ':' + clean(item.guid);
            if (urls.has(url) || (id && ids.has(id))) { duplicates++; continue; }
            urls.add(url);
            if (id) ids.add(id);
            rows.push([kind, clean(item.publishedAt), clean(item.source), clean(item.title), url]);
        }
    }
    if (!rows.length && skipped) throw Error('No usable rows. Check the file order and export all fields as JSON.');
    rows.sort((a, b) => (Date.parse(b[1]) || 0) - (Date.parse(a[1]) || 0));
    return { rows, duplicates, skipped };
}

export function toCSV(rows) {
    function cell(value) {
        const s = /^[\s\x00-\x1f]*[=+\-@＝＋－＠]/u.test(value) ? "'" + value : value;
        return '"' + s.replaceAll('"', '""') + '"';
    }
    return '\uFEFF' + [['Type', 'Published', 'Source', 'Headline', 'URL'], ...rows]
        .map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

function init() {
    const el = id => document.getElementById(id);
    function prepare() {
        const links = ['news', 'releases'];
        try {
            const pair = watchInputs(el('topic').value, el('watch-name').value);
            for (const key of links) {
                el(key).href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(pair[key], null, 2) + '\n');
            }
            el('input-status').textContent = 'Ready for ' + pair.news.queries[0] + ' · ' + pair.news.monitorStoreName + ' / ' + pair.releases.monitorStoreName;
        } catch (err) {
            for (const key of links) el(key).removeAttribute('href');
            el('input-status').textContent = err.message;
        }
    }
    for (const id of ['topic', 'watch-name']) el(id).addEventListener('input', prepare);
    prepare();

    let revision = 0;
    const out = el('briefing'), status = el('merge-status');
    async function update() {
        const current = ++revision;
        if (out.hasAttribute('href')) URL.revokeObjectURL(out.href);
        out.hidden = true;
        out.removeAttribute('href');
        const files = ['articles', 'wires'].map(id => el(id).files[0]);
        status.textContent = 'Choose both JSON files.';
        if (!files.every(Boolean)) return;
        try {
            if (files.some(file => file.size > 5 * 1024 * 1024)) throw Error('Choose files up to 5 MiB each.');
            const arrays = await Promise.all(files.map(async file => JSON.parse((await file.text()).replace(/^\uFEFF/, ''))));
            if (current !== revision) return;
            const { rows, duplicates, skipped } = mergeExports(...arrays);
            status.textContent = rows.length + ' rows · ' + duplicates + ' repeats removed · ' + skipped + ' invalid or error rows skipped';
            if (rows.length) {
                out.href = URL.createObjectURL(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' }));
                out.hidden = false;
            }
        } catch (err) {
            if (current === revision) status.textContent = err instanceof SyntaxError ? 'Invalid JSON. Export the dataset as a JSON array.' : err.message;
        }
    }
    for (const id of ['articles', 'wires']) el(id).addEventListener('change', update);
}
if (typeof document !== 'undefined') init();

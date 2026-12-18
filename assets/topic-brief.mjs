// Shared by the browser preview and the downloaded n8n Code node. No network or state.
export function topicBrief(records) {
    if (!Array.isArray(records) || records.length > 5000) throw Error('Choose a JSON array of up to 5,000 Google News rows.');
    const clean = s => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    const seen = new Map();
    const counts = new Map();
    for (const row of records) {
        const id = clean(row?.guid), title = clean(row?.title), url = clean(row?.googleUrl);
        const tags = row?.matchedQueries;
        if (!id || !title || !/^https:\/\/news\.google\.com\/[^\s\\]+$/i.test(url) || row.error || row.errorCode)
            throw Error('Missing article ID, title or Google News link, or an error row. Check the original dataset.');
        if (!Array.isArray(tags) || !tags.length || tags.some(tag => !clean(tag)))
            throw Error('Export all fields as JSON after enabling includeMatchedQueries. Every row needs a matchedQueries list.');
        if (!seen.has(id)) seen.set(id, { guid:id, title, googleUrl:url, source:clean(row.source),
            publishedAt:clean(row.publishedAt), tags:new Set() });
        const item = seen.get(id);
        if (item.title !== title || item.googleUrl !== url) throw Error('Conflicting rows share an article ID. Check your export.');
        for (const tag of tags.map(clean)) {
            if (item.tags.has(tag)) continue;
            item.tags.add(tag);
            counts.set(tag, (counts.get(tag) || 0) + 1);
        }
    }
    const articles = [...seen.values()].sort((a,b) => (Date.parse(b.publishedAt)||0) - (Date.parse(a.publishedAt)||0))
        .map(({tags,...item}) => ({...item,matchedQueries:[...tags]}));
    const topics = [...counts].map(([name,articles]) => ({name,articles}));
    const matches = topics.reduce((n,x) => n + x.articles, 0);
    const text = articles.map((a,i) => [
        (i+1) + '. ' + a.title, [a.source,a.publishedAt].filter(Boolean).join(' · '),
        a.matchedQueries.join(' / '), a.googleUrl
    ].filter(Boolean).join('\n')).join('\n\n');
    return { uniqueArticles:articles.length, matches, topics, articles,
        text: text || 'No rows returned. Check run status, feed coverage, history and spending limits in Apify.' };
}

// Example content is fictional. These are topic searches, not links to actual reporting.
export const examples = [
    ['Battery recycling plant opens an electric vehicle research lab', [0,1,2]],
    ['Electric vehicle makers test a new charging standard', [0]],
    ['Battery recycling team pilots a second recovery method', [1,2]]
].map(([title,indices],i) => {
    const labels = ['electric vehicles','battery recycling','battery research'];
    return {guid:'example-'+i, title, source:'Example feed', matchedQueries:indices.map(n=>labels[n]),
        googleUrl:'https://news.google.com/search?q='+encodeURIComponent(labels[indices[0]])};
});

if (typeof document !== 'undefined') {
    const input = document.getElementById('brief-input');
    const output = document.getElementById('brief-text');
    const status = document.getElementById('brief-count');
    const download = document.getElementById('brief-download');
    let objectUrl, version = 0;
    function reset() {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        download.hidden = true;
        download.removeAttribute('href');
        output.textContent = '';
    }
    function show(rows, label) {
        const result = topicBrief(rows);
        status.textContent = label + ' · Articles ' + result.uniqueArticles + ' · Topic matches ' + result.matches;
        output.textContent = result.text;
        if (!result.uniqueArticles) return;
        objectUrl = URL.createObjectURL(new Blob([result.text], {type:'text/plain;charset=utf-8'}));
        download.href = objectUrl;
        download.hidden = false;
    }
    function preview() {
        version++;
        input.value = '';
        reset();
        show(examples, 'Fictional example');
    }
    document.getElementById('brief-reset').addEventListener('click',preview);
    input.addEventListener('change',async () => {
        const file = input.files[0];
        if (!file) return preview();
        const current = ++version;
        reset();
        status.textContent = 'Reading your file…';
        try {
            if (file.size > 5 * 1024 * 1024) throw Error('Choose a file up to 5 MiB.');
            const raw = await file.text();
            if (current !== version) return;
            show(JSON.parse(raw.replace(/^\uFEFF/,'')), 'Your export');
        } catch (error) {
            if (current === version) status.textContent = error instanceof SyntaxError ? 'Choose a valid Google News JSON export.' : error.message;
        }
    });
    preview();
}

import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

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

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
    const input=process.argv[2] ? process.argv[2] : new URL('./example.json',import.meta.url);
    try {
        const result=topicBrief(JSON.parse(readFileSync(input,'utf8')));
        console.log(JSON.stringify(result,null,2));
    } catch (error) {console.error(error.message); process.exitCode=1;}
}

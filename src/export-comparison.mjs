import {createHash} from 'node:crypto';
import {esc} from './render.mjs';

// Self-contained so the file inputs and all customer data stay inside an opaque-origin frame.
export function compareExports(kind, previous, current) {
    const modes = {
        postId: {key:['postId'], fields:['text','reactions','comments']},
        url: {key:['url'], fields:['markdown']},
        itemId: {key:['country','itemId'], fields:['price'], money:'currency'},
        listingId: {key:['type','listingId'], fields:['priceTwd']},
    };
    if (!Object.hasOwn(modes,kind)) throw Error('Choose a supported export.');
    const mode = modes[kind];
    const str = x => typeof x === 'string' && x.trim().length > 0;
    const index = (data, label) => {
        if (!Array.isArray(data) || !data.length || data.length > 20000)
            throw Error(label + ' needs a JSON array with 1 to 20,000 rows.');
        const out = new Map();
        for (const [i,r] of data.entries()) {
            const fail = reason => { throw Error(label + ' row ' + (i+1) + ' · ' + reason); };
            if (!r || typeof r !== 'object' || Array.isArray(r) || r.error || r.errorCode || r.partial === true)
                fail('Check run errors or partial output first.');
            const id = mode.key.map(k => {
                if (str(r[k])) return r[k].trim();
                if (k.endsWith('Id') && Number.isSafeInteger(r[k]) && r[k] >= 0) return String(r[k]);
                fail('Missing or unsafe ' + k + '. Export long IDs as text.');
            });
            if (kind === 'listingId' && r.type !== 'rent') fail('Use rental listings only.');
            if (kind === 'postId' && !str(r.text) && !str(r.postUrl)) fail('Missing post content and URL.');
            if (kind === 'url' && (!str(r.markdown) || (r.statusCode != null && !(r.statusCode >= 200 && r.statusCode < 300))))
                fail('Use full successful pages with Markdown included.');
            if (mode.money && !str(r.currency)) fail('Currency is missing.');
            if (kind === 'itemId' || kind === 'listingId') {
                const value = r[mode.fields[0]];
                if (!Number.isFinite(value) || value < 0) fail('Price must be a non-negative number.');
            }
            const key = JSON.stringify(id);
            if (out.has(key)) fail('Duplicate key. Use one observation per item.');
            out.set(key, {row:r,id});
        }
        return out;
    };
    const a = index(previous,'Earlier file'), b = index(current,'Later file');
    const added = [], changes = [], absent = [];
    let unchanged = 0;
    for (const [key,{row,id}] of b) {
        const old = a.get(key)?.row;
        if (!old) { added.push(row); continue; }
        if (mode.money && old.currency !== row.currency) throw Error('Currency changed for a matching item. Compare one currency at a time.');
        const fields = mode.fields.filter(f => old[f] !== row[f]);
        if (!fields.length) { unchanged++; continue; }
        const change = {id,fields,previous:old,current:row};
        if (kind === 'itemId' || kind === 'listingId') {
            const f = fields[0];
            change.currency = mode.money ? row.currency : 'TWD/month';
            change.delta = Number((row[f]-old[f]).toFixed(6));
            change.percent = old[f] === 0 ? null : Number((100*change.delta/old[f]).toFixed(2));
        }
        changes.push(change);
    }
    for (const [key,{id}] of a) if (!b.has(key)) absent.push(id);
    return {added, changes, unchanged, absent};
}

function bindComparison(kind, compare) {
    const el = id => document.getElementById(id);
    const status = el('status'), link = el('save'), button = el('run');
    const inputs = [el('before'), el('after')];
    let blobURL;
    function clear() {
        link.hidden = true;
        link.removeAttribute('href');
        if (blobURL) URL.revokeObjectURL(blobURL);
        blobURL = null;
        status.textContent = 'Select both exports from the same search or source.';
        button.disabled = !inputs.every(x => x.files.length);
    }
    for (const input of inputs) input.addEventListener('change',clear);
    button.addEventListener('click',async () => {
        clear();
        button.disabled = true;
        for (const input of inputs) input.disabled = true;
        try {
            const files = inputs.map(x=>x.files[0]);
            if (files.some(x=>!x || x.size > 8*1024*1024)) throw Error('Use two JSON files up to 8 MB each.');
            const data = await Promise.all(files.map(async f=>JSON.parse((await f.text()).replace(/^\uFEFF/,''))));
            const report = compare(kind,...data);
            status.textContent = [report.added.length+' new',report.changes.length+' changed',report.unchanged+' unchanged',report.absent.length+' absent'].join('  ·  ');
            blobURL = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
            link.href = blobURL;
            link.hidden = false;
        } catch (error) {
            status.textContent = error instanceof SyntaxError ? 'Invalid JSON. Use the JSON array export, not JSONL or CSV.' : error.message;
        } finally {
            for (const input of inputs) input.disabled = false;
            button.disabled = false;
        }
    });
}

export function comparisonFrame(kind) {
    const help = {
        postId:'Match post IDs and find new posts, edits and changes to engagement counts.',
        url:'Compare the full Markdown for each URL. Include unchanged page bodies in both files.',
        itemId:'Match products by country and item ID. See price changes in local currency and percent.',
        listingId:'Match rental IDs and compare monthly rent in TWD. Use rental exports only.',
    };
    if (!Object.hasOwn(help,kind)) throw Error('Unknown comparison type');
    const code = ('('+bindComparison.toString()+')('+JSON.stringify(kind)+','+compareExports.toString()+');').replaceAll('\r\n','\n');
    const digest = createHash('sha256').update(code).digest('base64');
    const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<style>
*{box-sizing:border-box}body{margin:0;background:#fbfaf6;color:#16150f;font:15px/1.5 system-ui,sans-serif;padding:16px}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:12px}
label{display:grid;gap:6px;min-width:0;font-weight:600}input{width:100%;min-width:0;border:1px dashed #898775;padding:10px;border-radius:8px;background:#f3f0e8}
input::file-selector-button{font:inherit;border:0;background:none;font-weight:bold;color:#06664b;cursor:pointer}
button,a{display:inline-block;font:inherit;font-weight:650;border:0;border-radius:7px;padding:10px 14px;cursor:pointer}
button{background:#06664b;color:white}button:disabled{background:#605e54;cursor:default}a{color:#06664b}a[hidden]{display:none}
p{margin:12px 0 0}#status{font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
</style></head><body>
<section><label>1 · Earlier JSON<input type="file" accept=".json,application/json" id="before"></label>
<label>2 · Later JSON<input type="file" accept=".json,application/json" id="after"></label></section>
<p><button id="run" type="button" disabled>Compare files</button> <a id="save" download="changes.json" hidden>Save report ↓</a></p>
<p role="status" id="status">Select both exports from the same search or source.</p>
<script>${code}</script></body></html>`;
    return `<section id="compare"><h2>Compare two exports</h2><p>${help[kind]} Use complete, successful runs with the same filters and limits. Files stay in your browser. Choose JSON arrays up to 8 MB and 20,000 rows each.</p>
<iframe title="Compare two JSON exports locally" sandbox="allow-scripts allow-downloads" style="width:100%;height:clamp(260px,calc(660px - 65vw),390px);border:1px solid var(--rule);border-radius:12px" srcdoc="${esc(doc)}"></iframe>
<p class="fine">The report contains new rows and both versions of changed rows. An absent ID can reflect a search limit or an incomplete run. Check the source before treating it as removed.</p></section>`;
}

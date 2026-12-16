import {esc} from './render.mjs';
import {QUICKSTARTS} from './quickstarts.mjs';

// Prefer the reviewed, bounded recipe. A catalog prefill is only an editable example.
export function firstRun(actor) {
    const recipes = QUICKSTARTS.filter(r => r.actor === actor.name);
    if (recipes.length) {
        return `<nav aria-label="Starter workflows" data-first-run="recipe"><strong>Start with a small run</strong>
<ul>${recipes.map(r => `<li><a href="/start/${esc(r.slug)}/">${esc(r.title)}</a>${r.key ? ' · <a href="/start/'+esc(r.slug)+'/#compare">Compare two exports</a>' : ''}</li>`).join('')}</ul>
<p class="fine">Each walkthrough includes a sample input and a manual n8n workflow. Check pricing and set a run budget before starting.</p></nav>`;
    }
    if (!actor.prefill || !Object.keys(actor.prefill).length) {
        return '<p class="fine" data-first-run="configure">Choose your input in Apify. Review the default settings, pricing and run budget before starting.</p>';
    }
    return `<details data-first-run="input"><summary style="cursor:pointer"><strong>Preview the example input</strong> · JSON</summary>
<p>Replace the example values with your own. Check the limits and set a maximum cost per run on Apify. Copying or downloading this file starts no run.</p>
<pre id="starter-input" style="overflow:auto;max-width:100%"><code>${esc(JSON.stringify(actor.prefill, null, 2))}</code></pre>
<p><button class="btn" type="button" data-copy-input hidden>Copy JSON</button> <a href="/inputs/${esc(actor.name)}.json" download>Download JSON</a> <span role="status" data-copy-status></span></p>
</details><script type="module" src="/assets/starter.js"></script>`;
}

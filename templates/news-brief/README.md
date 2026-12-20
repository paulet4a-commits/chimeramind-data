# Google News topic brief for n8n and Node.js

Which topics put a headline on your watchlist? Keep one entry per Google News feed ID and list every search that matched it in this batch.

| Fictional article | Electric vehicles | Battery recycling | Battery research |
|---|:---:|:---:|:---:|
| Recycling plant opens an EV research lab | ✓ | ✓ | ✓ |
| Vehicle makers test a charging standard | ✓ | | |
| Recycling team tests a recovery method | | ✓ | ✓ |

The example contains **3 articles and 6 article–topic matches**. Each topic appears twice. The sample links open Google News searches. The headlines are invented.

## Try the offline example

In n8n, import `offline-demo.n8n.json` from a file. Run it manually and open **Count matches and build one brief**. Inspect `uniqueArticles`, `matches`, `topics` and the plain-text `text` field. This workflow only uses a manual trigger, two Code nodes and a note. It makes no requests, needs no API key and sends no messages.

Or use Node.js 20+ in this folder. No packages to install.

```sh
node brief.mjs
node --test brief.test.mjs
node brief.mjs example.json
```

Replace the file name with a local JSON export for your own brief. Expect an array of up to 5,000 records containing `guid`, `title`, `googleUrl` (HTTPS on news.google.com) and a nonempty `matchedQueries` array of strings. Optional fields are `source` and `publishedAt`. Export all fields as JSON to preserve arrays. Keep customer data and credentials out of public files.

## What counts as one article?

Repeated IDs merge topic labels. A different headline or link for the same ID stops the script so you can check the input. Separate publishers can have different IDs for the same event. There is no cross-run memory in this offline example.

## Optional live search

For a single search, a Google News RSS feed may be enough. To follow several searches, see the [Google News workflow and browser example](https://data.chimeramind.com/workflows/news-monitor/?utm_source=github&utm_medium=referral&utm_campaign=news_brief_20261220). Its full template has a separate paid branch. Keep liveMode off for the example.

The optional `search-input.json` illustrates a one-day query window with a maximum of 20 results per run and 10 per query. Check current pricing first. **A live start can cost money even when it returns no results.** Set up Header Auth in n8n's credential manager for the full template. Keep secrets out of the JSON. Choose your own monitorStoreName for each watchlist, reuse it to skip stored IDs and leave includeMatchedQueries enabled.

Check the run status and OUTPUT, COVERAGE and ERRORS before retrying a timeout or interpreting an empty result. History, feed coverage and budget limits can all affect the results.

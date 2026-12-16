---
title: PR Newswire API Alternative: Press Release Monitor
h1: Monitor PR Newswire and GlobeNewswire releases by keyword
short: Press release monitor
kicker: News & competitor monitoring
actor: press-release-monitor
description: Filter PR Newswire and GlobeNewswire feeds by keyword, add Business Wire optionally and skip previously delivered releases on scheduled runs.
updated: 2026-12-16
---

**Press Release Monitor** reads public RSS feeds from PR Newswire and GlobeNewswire by default. Add Business Wire to the sources if needed. Its feed can be sparse or empty. The Actor returns one row per matching release and works independently of the wires’ official APIs.

[Build a Google News and press release watchlist](/workflows/news-monitor/) with two bounded JSON inputs and a local CSV merger.

## What you get

Each row is one press release with these fields:

- `source`: `prnewswire`, `businesswire` or `globenewswire`
- `title`, `url` (the canonical link on the wire's own site) and `publishedAt` (ISO date)
- `summary`: the feed description with HTML stripped, up to 1,000 characters
- `company`: a heuristic name taken from the headline (see the FAQ)
- `categories`: values from the feed's own category tags, when a wire publishes any
- `matchedKeywords`: which of your keywords appear in the title or summary
- `body`: up to 8,000 characters of full text, only when **Fetch full release text** is on
- `guid`, `error` and `scrapedAt`

Check the run’s `OUTPUT` and `ERRORS` records for failed feeds. The other wires can still return releases.

{{sample}}

{{cta}}

## Call it from code

Here is a bounded example input. Every key and range comes from the Actor's input schema:

```json
{
    "sources": ["prnewswire", "globenewswire"],
    "keywords": ["funding", "acquisition"],
    "maxItemsPerSource": 50,
    "sinceHours": 24,
    "includeBody": false,
    "maxConcurrency": 3
}
```

`maxItemsPerSource` accepts 1 to 1000, `sinceHours` 0 or more (0 disables the time filter) and `maxConcurrency` 1 to 20. The code below runs the Actor's default prefill, which you can change to the input above:

{{code}}

## Recipes

### Monitor a competitor
Put the competitor's name in **Keywords**. Matching is a case-insensitive substring match against the title and summary only, not the full body.

### Keyword alerts for sales triggers
Use keywords such as `funding`, `acquisition` or `partnership`, set **Only releases from the last N hours** to `24`, and put the run on an Apify schedule. The README describes attaching a webhook so each run can feed Slack, email or a CRM.

### A feed for an AI agent
The README states that the Actor is pay-per-event and callable through the Apify MCP server. An agent passes `keywords` and receives matching releases, which it can summarize into a briefing.

## How much does it cost?

The Free plan rate is **{{price}}** plus Actor Start fees. Compare primary event rates across plans below.

{{pricing}}

Set **Maximum cost per run** and the Actor trims the collected releases, newest first, to what the budget covers. These are primary event rates; check the Actor's Pricing tab for the full list.

## How it compares

| Option | Good at | Watch out for |
|---|---|---|
| **This Actor** | Two default wires, optional Business Wire, keyword filters, saved watchlists and structured export | Feeds hold recent items only. Older releases can drop out between runs. |
| A wire's own website | Reading any release in full in a browser | Manual; no keyword alerts and no structured export |
| Google Alerts | Simple email alerts | The README notes it indexes with a delay and sends email rather than a dataset |
| Paid PR databases or media monitoring | Searchable archives, usually a subscription | Check what the vendor covers and what it costs before you commit |
| An official vendor API, where one exists | Vendor-supported access and terms | Check availability and terms with the vendor; this guide does not verify one |

## FAQ

### Does PR Newswire have a public API?
This guide does not confirm whether PR Newswire offers an API. What the Actor does is read PR Newswire's public RSS feed. To get PR Newswire releases, select the PR Newswire source and run the Actor. Release pages are fetched only when **Fetch full release text** is on.

### Is there a Business Wire API?
This Actor reads the public RSS feed when you add `businesswire` to `sources`. Coverage can be limited. Check the run summary for missing feeds.

### Is this the full wire archive?
No. Each feed holds only the wire's most recent releases. Run the Actor on a schedule with **Only releases from the last N hours** to build your own history over time.

### Why is the company field sometimes wrong?
It is a heuristic, not a named-entity extractor. It takes the title text before the first of " Announces", " Reports", " Launches" or a comma, and falls back to the feed's creator or contributor field when the title has none of those markers. Check it on securities-style notices, where the fragment before the marker may not be the filer.

### Why are categories empty for PR Newswire and Business Wire?
The README says their RSS feeds do not publish a standard category tag on releases. GlobeNewswire's category tags carry stock ticker and ISIN codes rather than topic names, and the Actor passes them through as they are.

### Do I need an API key?
No. The README says the Actor needs no API key.

### How do I avoid getting the same release twice?
Set `monitorStoreName` to a unique name such as `funding-releases`. Keep that name on later runs to skip releases the Actor remembers. Use a different name for each watchlist. The time filter alone can return duplicates across runs.

### Can I export the results?
Yes. You can export JSON, CSV, Excel or HTML from the Output tab or through the API, and the dataset has ready-made Overview and Full detail views.

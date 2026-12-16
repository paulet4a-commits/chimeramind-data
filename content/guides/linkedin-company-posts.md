---
title: LinkedIn Company Posts to Google Sheets with n8n
h1: Track LinkedIn company posts in Google Sheets
short: LinkedIn company posts
kicker: Company research
actor: linkedin-company-posts-scraper
description: Download a manual n8n workflow to update one Google Sheets row per public LinkedIn company post. Keep long IDs intact and track reaction and comment counts.
updated: 2026-12-16
---

A weekly company update is easier to review when each post appears once. Start with one organization and a small spreadsheet. [Download the input or the n8n workflow](/start/linkedin-company-posts/).

## Set up the Google Sheets workflow

[Download the n8n workflow](/templates/linkedin-posts-to-sheets.n8n.json) and [the CSV header row](/templates/linkedin-posts-headers.csv). If the JSON opens in your browser, save the file. Importing it leaves the workflow inactive. Each manual execution can incur Apify charges.

1. Import the CSV into a new, dedicated Google Sheets tab. Keep the seven headers in row 1. Leave the rows below empty.
2. Import the JSON into n8n. In the final Google Sheets node, connect your account and select the spreadsheet and tab. Choose **Append or Update Row**, match on `postKey` and keep the values in raw format.
3. In the HTTP Request node, select an n8n HTTP Header Auth credential for Apify. Store the bearer value in that credential. Replace the sample company in the JSON body. The request sets `maxTotalChargeUsd` to 0.10. Review current pricing and keep your first test small.
4. Execute once. Open a post link from the sheet and verify the counts. A second run with the same post should update its row. Run one sync at a time. Check Apify after a timeout before retrying.

The workflow prefixes each ID with `li:` to preserve its digits. It stores the latest visible text and counts and leaves absent posts in place. An invalid or duplicate ID stops the batch before the sheet update. A write failure may leave a partial spreadsheet. Check the dataset before retrying. Use [the local export comparison](/start/linkedin-company-posts/#compare) for a before-and-after report.

## Check the first export

Use the public company slug after `/company/`. For example, the slug for the Microsoft company page is `microsoft`. Run the input below once after checking the maximum cost in Apify.

```json
{
  "companies": [
    "microsoft"
  ],
  "onlyNew": false
}
```

Open two `postUrl` links. Check that the company and displayed text match the cards. An activity ID can be too long for a spreadsheet number, so import `postId` as text. Keep the full ID for matching. The timestamp in `postedAt` is derived from the activity ID. Use `scrapedAt` for the time you observed the post.

## Keep one row per post

For a history of announcements, look up each `postId` before adding a row. If a row exists, update the counts and observation time. Keep the earlier text separately if you need an edit history.

For a feed of new posts only, set `monitorName` to a stable name such as `weekly-company-news` and enable `onlyNew`. Use the first successful monitored run as the baseline. Later runs skip posts already delivered by that monitor. Use a different name for an independent feed.

{{cta}}

## Decide when to check again

A public page exposes a short window of recent posts. If the oldest card on the next run is newer than your previous check, you may have missed posts. Compare overlapping IDs before committing to a weekly schedule.

{{pricing}}

## FAQ

### Can I use this to collect comments?

The post card gives a comment count. This company feed does not provide a list of people who commented.

### Why did a successful run return no rows?

When only-new mode is on, check the zero-result reason and the monitor name. Confirm an earlier run returned the posts before treating the feed as unchanged.

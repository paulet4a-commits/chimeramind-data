---
title: LinkedIn Company Posts Scraper for n8n and Make
h1: Track new LinkedIn company posts
short: LinkedIn company posts
kicker: Company research
actor: linkedin-company-posts-scraper
description: Export recent posts from one public company page. Use the post ID to keep your spreadsheet free of duplicates.
updated: 2026-12-16
---

A weekly company update is easier to review when each post appears once. Start with one organization and a small spreadsheet. [Download the input or the n8n workflow](/start/linkedin-company-posts/).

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

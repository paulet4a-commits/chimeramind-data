---
title: Lazada Price Tracker for Malaysia with n8n and Make
h1: Track Lazada product prices in Malaysia
short: Lazada price tracking
kicker: E-commerce
actor: lazada-scraper
description: Collect up to five listings from one Lazada search. Compare local prices by product ID without mixing currencies or sponsored placements.
updated: 2026-12-16
---

A product can move from the first to the fifth search result without its price changing. Match observations by item ID and marketplace before calculating a price difference. [Get the five-product starter and n8n workflow](/start/lazada-price-tracker/).

## Collect one local sample

Use a single marketplace to keep currency consistent. The example searches Malaysia, skips sponsored listings and leaves review text off. Check the budget in Apify before running.

```json
{
  "keywords": "phone case",
  "countries": "MY",
  "maxProducts": 5,
  "includeSponsored": false,
  "includeReviews": false
}
```

## Compare the same listing twice

Keep `country`, `itemId`, `title`, `url`, `price`, `currency` and `scrapedAt`. Import the ID as text. Confirm the seller and selected variant on the product page. A crossed-out original price is a seller comparison, so use your own earlier observation for historical changes.

In a spreadsheet, put the previous price in C and current price in D. For two observations of the same item in the same currency, use `=IF(AND(ISNUMBER(C2),ISNUMBER(D2),C2>0),D2/C2-1,"")` and format the result as a percentage. Leave the cell blank if either price is missing.

{{cta}}

## Expand to a second country

Use a separate search with `countries` set to `SG` for Singapore. Keep MYR and SGD in different series. Stock, shipping and vouchers can differ across storefronts.

{{pricing}}

## FAQ

### Does a missing result mean the product sold out?

No. Search rank changes can push it beyond the five-product sample. Check the product URL and any available stock flag before reporting a change.

### Can I get review text too?

Enable reviews after checking the first price export. Start with a small review limit and review the extra work before scheduling.

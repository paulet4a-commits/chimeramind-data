---
title: 591 Taiwan Rental Listings to a Spreadsheet with n8n
h1: Export Taipei rentals from 591.com.tw
short: Taipei rentals on 591
kicker: Real estate
actor: taiwan-591-property-scraper
description: Start with five rental listings in Taipei. Compare monthly rent in TWD and group listings by district before expanding the search.
updated: 2026-12-16
---

Use one Taipei search to check that a rental spreadsheet keeps monthly rent separate from total sale prices. [Get the manual starter, n8n file and Make steps](/start/taiwan-591-rentals/).

## Start with five Taipei rentals

The search uses 台北市 for Taipei City. Review the budget in Apify before starting. Detail fetching stays off for the first sample.

```json
{
  "listingType": "rent",
  "regions": [
    "台北市"
  ],
  "maxResults": 5,
  "includeDetails": false,
  "onlyNew": false
}
```

## Read the local units

| Column | Check before comparing |
| --- | --- |
| `listingId` and `url` | Keep the ID as text and open the original listing. |
| `type` and `priceTwd` | For rent, the amount is monthly TWD. For sale, it is the total price. |
| `district` and `kind` | Group similar locations and housing types. |
| `areaPing` | One ping (坪) is about 3.3 square metres. Leave missing sizes blank. |

If monthly rent is in B2 and area in ping is in C2, use `=IF(AND(ISNUMBER(B2),ISNUMBER(C2),C2>0),B2/C2,"")` to get monthly rent per ping. Check a few rows against the original listings before aggregating.

{{cta}}

## Track new listings

For a new-listings feed, keep the same city and filters, set a distinct `monitorName` and enable `onlyNew`. Save the first successful result as a baseline. To compare asking rents on existing listings instead, keep only-new mode off and match observations by ID.

{{pricing}}

## FAQ

### Are five results enough to estimate a district’s rent?

No. The first rows reflect search order. Use comparable housing types and a larger reviewed sample for any summary.

### Can I check New Taipei City separately?

Yes. Replace 台北市 with 新北市 and store the results under a different search name.

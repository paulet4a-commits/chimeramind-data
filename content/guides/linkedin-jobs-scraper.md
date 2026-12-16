---
title: LinkedIn Jobs Scraper | Daily Job Alerts, CSV and Alternatives
h1: Track new LinkedIn jobs and export them to CSV
short: LinkedIn Jobs Scraper
kicker: Jobs
actor: linkedin-jobs-scraper
description: Set up a daily LinkedIn job search, skip listings you already saw and compare four Apify alternatives by result cost, startup fee and filters.
updated: 2026-12-16
---

For an occasional search, start with [LinkedIn Jobs](https://www.linkedin.com/jobs/) for free. If your team keeps a hiring spreadsheet, run one public search on a schedule and append the new postings. You can [compare four Apify alternatives](#linkedin-jobs-scraper-alternatives) before choosing a tool.

## Start a daily hiring tracker

[Open the sample input](/assets/linkedin-jobs-daily.json) or copy it below. This example checks up to 25 results for a Berlin team. The seven-day window gives successive runs overlapping listings.

```json
{
  "keywords": "data analyst",
  "location": "Berlin",
  "datePosted": "pastWeek",
  "maxJobs": 25,
  "includeDescription": false,
  "monitorStoreName": "analyst-berlin-week",
  "onlyNewJobs": true,
  "checkClosedJobs": false
}
```

1. Edit the role, location and store name. Use a distinct store name for each feed. Leave descriptions off for a quick first check.
2. Paste the JSON in the Actor's input editor. Set a run budget, run once and verify the titles, companies and links. The first run establishes a baseline and can return billable rows.
3. Repeat with the same account, settings and store. With `onlyNewJobs` on, previously seen jobs are skipped. An empty second export can be normal. Check the run status before treating it as a quiet day.
4. Once the sample fits, schedule a daily run. Append new rows to your sheet using `jobId` as the unique key. A result cap can miss postings in a busy market. Split busy feeds by city or role.

{{cta}}

## How it works (and what it doesn't do)

The tool reads the same public guest job pages that anyone sees on linkedin.com without signing in. It never logs in, never uses a session and never touches profiles or private data. The trade-off is that it sees what a logged-out visitor sees: LinkedIn caps any single search at roughly 1,000 results, and some fields (pay, applicant count) appear only when LinkedIn shows them publicly.

## What you get

One row per job:

{{sample}}

| Field | Meaning |
|---|---|
| `jobId`, `url` | LinkedIn's posting ID and the direct job link |
| `title`, `company`, `companyUrl`, `companyLogo` | Position, hiring company, its LinkedIn page and logo |
| `location`, `postedAt`, `postedText` | Job location, ISO posting date and LinkedIn's relative text ("2 weeks ago") |
| `salary` | Pay range as written in the posting text, copied unchanged. Null when the posting states no range |
| `applicants` | Applicant count, when LinkedIn displays it |
| `seniority`, `employmentType`, `jobFunction`, `industries` | The job criteria LinkedIn lists on the posting |
| `description`, `descriptionHtml` | Full description as plain text and HTML, when **Include job descriptions** is on |
| `easyApply` | Whether the job uses LinkedIn's Easy Apply |
| `keyword`, `searchLocation` | Which of your searches found the job |

## Step-by-step

1. Type what you are looking for in **Keywords**, such as `data analyst`. Run several searches in one job by separating them with semicolons: `python; golang`.
2. Set **Location** (`Berlin`, `Austin, TX`, `Germany`) or leave it empty for worldwide. Use **Locations** to repeat the same search in several places.
3. Narrow the results with **Date posted** (`past24h`, `pastWeek`, `pastMonth`), **Work type** (onsite, remote, hybrid), **Experience level** (the input field is `experienceLevel`: internship, entry_level, associate, mid_level, senior, manager, director, executive) and **Job type** (full-time, part-time, contract, temporary, internship, volunteer).
4. Set **Max jobs** for the whole run. Decide whether you need **Include job descriptions**: descriptions cost one extra request per job, so leave them off when titles and companies are enough.
5. Click **Start** and export to JSON, CSV or Excel.

Already have a search set up on linkedin.com with the filters you like? Paste its URL into **Search URLs**, and its keywords, location, date, work type, level and job type are applied for you.

## Filter out the noise before you pay

Filters that run before a job is returned keep unwanted rows out of your dataset, and dropped jobs are not charged:

- **Title includes** (`titleIncludes`): keep only titles containing one of these words or phrases, such as `["data engineer", "analytics engineer"]`. Matching is case-insensitive and on whole words.
- **Title excludes** (`titleExcludes`): drop titles containing words such as `senior`, `staff` or `intern`.
- **Exclude companies** (`excludeCompanies`): drop jobs from named companies, matched on the whole name.
- **Apply on company site only** (`externalApplyOnly`): return only jobs that send applicants to the company's own site. This costs one detail-page request per candidate job, so it is slower and a little more expensive.

```json
{
    "keywords": "data engineer",
    "location": "Germany",
    "datePosted": "pastWeek",
    "experienceLevel": ["entry_level", "associate", "mid_level"],
    "titleExcludes": ["senior", "staff", "intern"],
    "excludeCompanies": ["Example Staffing Ltd"],
    "includeDescription": false,
    "maxJobs": 100
}
```

{{cta}}

## Call it from code

{{code}}

## Use it in n8n or Make

In **n8n**, add an **HTTP Request** node: method `POST`, URL `https://api.apify.com/v2/acts/webdatatools~linkedin-jobs-scraper/run-sync-get-dataset-items`, a header `Authorization` with the value `Bearer YOUR_APIFY_TOKEN`, and a JSON body such as the one above. The response is an array with one item per job. In **Make**, use the **HTTP > Make a request** module with the same method, URL and header, body type Raw with JSON content, and **Parse response** on. Then iterate over the returned array with an iterator.

Synchronous calls wait for the run to finish, so use them for small searches. For large searches, start the run asynchronously and read the dataset when it completes.

[Download the n8n workflow (JSON)](/templates/linkedin-jobs-scraper.n8n.json) — a manual trigger, the HTTP Request node above and a placeholder for your token.

## Recipes

### Follow applicant growth

For a weekly hiring report, set `onlyNewJobs` to false and retain each dated export. Join rows on `jobId`. Use `applicantsGained` when both checks have counts. Leave unknown values blank. Returning known jobs again can increase the number of billable rows.

### Compare a role across cities
Search one title with several entries in **Locations**, for example London, Manchester, Berlin and Amsterdam, and set **Max jobs** high enough to cover them. Group the results by `searchLocation` to compare volume, the `seniority` mix, `applicants` (competition) and, where published, `salary`.

### Watch one company's openings
Open LinkedIn's job search, filter it to one company, copy the URL and paste it into **Search URLs** with **Keywords** left empty. Each run returns that company's current public postings. Compare `jobId` values from day to day to spot new and closed roles. For companies that use Greenhouse, Lever, Ashby or Workday, the [Hiring Signals](/tools/hiring-signals/) tool reads their own careers board, which is often more complete.

## How much does it cost?

{{pricing}}

A run can incur a start fee even if the export is empty. Set **Maximum cost per run** before scheduling. Check the current plan and event prices on Apify.

## LinkedIn Jobs scraper alternatives

Apify Store snapshot from 16 December 2026. Prices in USD use the FREE plan. The result column multiplies the primary event price by 1,000, excluding the separate start fee and optional events. The last column highlights documented inputs.

| Actor | 1,000 results | Per start | Useful for |
|---|---:|---:|---|
| [WebDataTools](/tools/linkedin-jobs-scraper/) | $0.25 | $0.00005 | Save a search history and return only new jobs |
| [valig](https://apify.com/valig/linkedin-jobs-scraper) | $0.40 | $0.001 | Skip specified job IDs and filter titles |
| [cheap_scraper](https://apify.com/cheap_scraper/linkedin-job-scraper) | $0.70 | $0.005 | Include or exclude locations and companies |
| [bebity](https://apify.com/bebity/linkedin-jobs-scraper) | $1.50 | $0.00005 | Search by industry and enrich company records |
| [curious_coder](https://apify.com/curious_coder/linkedin-jobs-scraper) | $2.00 | $0.00005 | Split a search by location and filter by distance |

For 30 starts with 25 billable results each, the WebDataTools events in this snapshot cost **$0.189** (750 × $0.00025 + 30 × $0.00005). Actual volume can change as the feed repeats. Optional AI analysis or company enrichment on other tools can add fees. Check each listing before running. To evaluate coverage, compare the job IDs that match your own filters on a small sample. Listed prices alone cannot tell you how many usable matches you will get.

## FAQ

### Do I need a LinkedIn account?
No. The tool reads LinkedIn's public guest job pages, the same pages you can open in a private browser window without signing in.

### Why do I get fewer than 1,000 jobs for a broad search?
LinkedIn caps each search at roughly 1,000 results. Split a broad search into narrower ones by location, date posted or experience level, and run them together: separate keywords with semicolons and list several locations.

### Can I filter by salary?
Not in the input. Pay appears only when the posting states a range, and it is copied as written, so filter the `salary` column after the run. Postings with no stated range keep `salary` empty.

### Why are salary and applicants empty on some jobs?
LinkedIn shows them only for some postings. When it does not display them publicly, the fields stay empty.

### What happens if LinkedIn throttles requests?
In the default `auto` proxy mode the tool starts with direct requests and switches to Apify's residential proxy only when it is blocked. Use `always` to use the proxy from the start, or `never` to stay direct.

### Is scraping LinkedIn jobs legal?
The tool collects publicly visible job postings only: no profiles, no private data and no login. You are responsible for how you use the data and for complying with LinkedIn's terms and local data-protection law (GDPR, CCPA) where you operate.

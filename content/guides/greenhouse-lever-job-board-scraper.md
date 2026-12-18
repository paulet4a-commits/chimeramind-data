---
title: Greenhouse, Lever and Ashby job scraper — Track open roles
h1: Track new job postings on Greenhouse, Lever, Ashby and Workday
short: Hiring Signals
kicker: Jobs
actor: hiring-signals
description: Export job listings or hiring summaries from ten applicant tracking systems. Compare daily snapshots and check for incomplete runs before marking a job closed.
updated: 2026-12-18
---

To track new roles, start with a company's public careers board and save a list of job IDs. To compare hiring across employers, request a summary for each board instead. Both modes use the same list of companies. The Free plan catalog rate is {{price}}, plus a run start fee.

## Choose a board and an export

| Goal | Input | What to save |
|---|---|---|
| Track openings on a known board | A board URL such as `https://jobs.lever.co/spotify` and `outputMode: "jobs"` | The board URL you supplied, each `jobId`, title and application link |
| Compare hiring by department | A board URL and `outputMode: "companies"` | `boardUrl`, `totalJobs`, `jobsByDepartment` and `jobsPostedLast30Days` |
| Find the right board | A company slug such as `stripe` in company mode | Check the employer behind each match before adding the URL to your watchlist |

## Supported job boards

Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Personio, Teamtailor, BambooHR and Workday. The tool reads each board's official public job-board data (for Greenhouse, for example, `boards-api.greenhouse.io`) — no browser, no proxy and no login.

You don't need to know which ATS a company uses. Give it a bare slug like `stripe` and it is checked against every board except Workday in parallel; every board that actually has postings is returned. Workday is the one exception: it identifies a company by a tenant *and* a site, so paste the full board URL (`https://<tenant>.wd<N>.myworkdayjobs.com/<site>`).

## What you get

Look for `jobId` to identify a posting and `totalJobs` to identify a board summary. The saved example below comes from a past run. The code further down uses the catalog input, which can select a different mode.

{{sample}}

In **One row per job** mode, each posting has these fields.

| Field | Meaning |
|---|---|
| `company`, `companyName`, `ats` | Your input, the name the board reports, and which ATS answered |
| `jobId`, `title`, `url` | The board's own posting ID, the job title and the public job page |
| `department`, `team`, `location`, `isRemote` | Org unit, sub-team, location as published, and a remote flag |
| `employmentType`, `postedAt` | Employment type as each ATS labels it, and the ISO date the posting went live |
| `salaryMin`, `salaryMax`, `salaryCurrency` | Pay ranges where the board publishes them (in practice Ashby, sometimes Recruitee) |
| `description` | Plain-text job description, HTML stripped, up to 5,000 characters (optional) |

In **One row per company** mode, each company becomes a summary: `totalJobs`, `remoteJobs`, `jobsByDepartment`, `jobsByLocation` (top 10), `newestPostedAt`, `oldestPostedAt`, `jobsPostedLast30Days`, `topTitles` (the five newest), `boardUrl` and `hiringVelocity` — `high` for 20+ new jobs in the last 30 days, `medium` for 5+, `low` for 1+, otherwise `none`.

## Step-by-step

1. Open the tool and add companies to **Companies**: bare slugs (`stripe`), board URLs (`https://jobs.lever.co/spotify`) or a mix.
2. Choose **Output mode**: *One row per job* for job aggregators and recruiters, *One row per company* for sales intelligence and competitor tracking.
3. Set **Max jobs per company** to cover the board you plan to track. The default of 200 keeps the newest postings per board in job mode. Company summaries ignore this setting.
4. Turn on **Include job descriptions** only if you need the full text, then click **Start** and export.

{{cta}}

## Call it from code

{{code}}

## Recipes

### Sales: find accounts that are scaling right now
Choose *One row per company* and sort by `jobsPostedLast30Days`. Check `jobsByDepartment` to see where openings are concentrated. Compare the same boards each month before drawing conclusions about changes in hiring.

### Track competitors' hiring every day
1. Save the first complete export as your baseline. Schedule the same board URLs daily in job mode.
2. Check the run’s `OUTPUT.partial`, `failedCompanies`, `companiesNotRun` and `ERRORS` before comparing exports. Keep the last complete snapshot for any board that failed, was skipped or reached the job limit.
3. Match postings by the pair **board URL and job ID**. New pairs are newly observed listings. A missing pair is a candidate for review. Confirm it on the employer’s board before sending a closure alert.

### Build a niche job board
Collect slugs of companies in your niche (climate tech, Rust shops, remote-first startups), run job mode with descriptions on, and filter on `isRemote` or `department`. Every row links to the original `url`, so applicants go straight to the employer's own page.

## How much does it cost?

{{pricing}}

Job mode bills each saved posting. Company mode bills each matched board summary, including zero-job summaries. A slug can match multiple boards. Use a specific board URL to narrow the run and set **Maximum cost per run** before starting.

## How it compares

| Approach | Good at | Watch out for |
|---|---|---|
| **This tool** | Ten ATS normalised into one schema; finds the right board from a bare slug; company summaries with hiring velocity | Only companies that run one of the ten supported boards; salaries only where the board publishes them |
| General job-site scrapers | Broad coverage across many employers by keyword | Duplicated and reposted listings; less complete per company; job sites often block automated access |
| Writing your own ATS clients | Full control | Ten payload shapes (JSON, XML, RSS), a dozen date formats, pagination quirks and boards that answer HTTP 200 for empty, merely reserved slugs |
| Paid hiring-data providers | Historical data and huge coverage | Subscription pricing; you don't see how the data was collected |

## FAQ

### Which ATS platforms are not supported?
Boards on SuccessFactors, iCIMS, JazzHR or Taleo aren't covered. Check the run’s ERRORS record for unmatched inputs.

### Why does a company show zero jobs?
NO_OPEN_JOBS indicates a readable board with no published openings. Job mode returns no postings for that board. Company mode bills a zero-job summary. SOURCE_UNAVAILABLE means the board could not be read, so keep the previous snapshot and try again later.

### Are salaries included?
Only where the board publishes them — in practice Ashby's compensation data and occasionally Recruitee. All other boards return empty salary fields.

### Why is the description empty for SmartRecruiters and Workday?
Their public list endpoints carry job metadata only; the description sits behind a separate per-job request that the tool skips to keep runs fast. All other boards return descriptions when **Include job descriptions** is on.

### Does it collect personal data?
No. It reads job listings that companies publish for candidates. You remain responsible for following each board's terms and the law where you operate.

### Can I run it on a schedule?
Yes. Compare complete daily exports using each board URL and job ID. Verify missing listings with the employer before marking a role closed.

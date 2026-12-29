# ADS post-audit release checklist

Follow-up to the December 25 master audit, after PR #30 and PR #31.

## Code delivered in this follow-up

- Search Console default report keeps totals required while independently marking failed breakdowns.
- Reuses unfiltered country/device data rather than repeating the same requests. Google requests have a 15-second fetch timeout.
- A missing row is not zero clicks; declining pages compare only observed rows on both sides. Unknown previous clicks stay null, and CTR/position comparisons require impressions in both periods.
- CSV and dashboard distinguish failed sections, no rows, and detailed query/page analysis not requested.
- Pagination clamps to the available page count; stale detailed-analysis requests cannot clear the current loading state.
- Remove routine successful-project notification and update debug logs while keeping failure diagnostics.
- Use Next Link for internal navigation on 404, pricing, services, contact-request cancel and project admin pages.

## Pre-existing improvements to preserve

Previous merged work added canonical and legacy-route handling, analytics consent and event filtering, lead persistence and retry logic, offer lifecycle and capacity checks, DB connection recovery, request memoization and public CMS invalidation, related guides, and reviewed CMS content refresh tooling. Do not re-run the CMS refresh blindly; see [public-cms-refresh.md](public-cms-refresh.md). That script's existence does not establish whether production data has been updated.

## Owner / production checks before declaring the audit complete

- Review PR/CI and preview deployment. Record the current production deployment for rollback.
- Test admin Search Console across unfiltered/filtered/empty/long ranges, load query/page analysis and export CSV. Compare totals against the official Google dashboard using identical filters/dates.
- On a controlled preview and test recipient, verify one contact and one project request each, mail error and retry behaviour, consent rejection and acceptance, and correct service/plan prefill.
- Review Google Search Console Links, Page indexing, Core Web Vitals, Crawl stats and Manual actions directly in Google. Save dated exports. The Search Analytics API does not provide those reports.
- Record mobile/desktop performance and keyboard/reduced-motion checks on home, service, project, blog and start-project templates. Do not treat a lab score as field evidence.
- Verify CMS content and current offer terms against original approvals. Confirm DB indexes with the owner; never drop historical data without a verified backup and approval.
- Media recovery inventory is not a completed hosting migration. Verify all recovered files and URL mappings outside the repo, configure an authorized storage account, test delivery and upload in preview, and only then update DB references with a rollback map.
- Owner: confirm case study outcomes/permissions, update GBP and Instagram links, review backlinks, check analytics and published Tag Manager container, configure GitHub branch protection/CI requirements.

No production database writes, OAuth changes, media migration, pricing or customer communications are part of this PR.

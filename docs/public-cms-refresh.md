# Public CMS refresh / release checklist

This release changes public metadata, selected service FAQ associations, pricing enquiry destinations, and public article markup. It does not change prices, billing intervals, client project classifications, historical proof, offer availability/capacity/dates, private enquiries, invoices or credentials.

## Production data
The initial targeted refresh was applied to 20 public records (9 services, 9 pricing plans, singleton settings and one New Year offer) using exact-field and updatedAt comparisons. Each original field was backed up before editing in `ads_public_cms_refresh_backups`, batch `atlas-20261226-ads-public-refresh-v1`. No values or credentials are committed. Source record IDs and exact before/after values are kept inside the private ADS database.

## Remaining article cleanup and index validation
Run locally from the ADS repo with Node 22, installed dependencies and an authorized `.env.local` containing MONGODB_URI explicitly targeting `aman-digital-solutions`. Never paste the URI into a PR or chat.

```powershell
git checkout main
git pull origin main
npm ci
npm run cms:refresh -- --ensure-indexes
```

Review the dry-run record/field table. The tool never reads leads; `--ensure-indexes` inspects the unique sparse submission-key index definitions alone. It refuses conflicting existing definitions, never drops indexes and uses no upserts. Creating a unique index can fail if duplicate legacy keys exist; stop and investigate rather than deleting records. The no-argument dry run does not write.

```powershell
npm run cms:refresh -- --apply --ensure-indexes
```

This creates a new backup batch before changing any public content. Copy the batch ID from the terminal. The script preserves existing editor markup and JSON-LD while correcting body H1s, known internal project aliases, and internal nofollow attributes. Changes are idempotent. The public renderer already normalizes those issues, so this persistent cleanup is safe to defer until after the review. Direct DB writes do not call Next.js cache invalidation; deploy/redeploy after changes, or allow the public cache interval to expire. Verify live rendering, not just database success.

If a specific batch must be reversed:

```powershell
npm run cms:refresh -- --apply --rollback=YOUR_BATCH_ID
```

Rollback only restores fields still matching this batch's after-values, so it skips concurrent edits and reports conflicts. Index creation is not reversed by content rollback. Keep backups until the release is verified.

## Merge/production QA
- Confirm GitHub checks pass; review and merge PR.
- Confirm the Git-connected production deployment succeeds.
- Check navigation and WhatsApp on mobile and desktop, homepage and all nine service pages; confirm enquiry form preselects the right service and offer context still works.
- Check pricing units and original price amounts, projects' honest classification labels, and FAQ schema/visible content.
- Review actual Search Console indexing/queries, URL Inspection and live robots/sitemap. Submit important changed URLs for inspection if appropriate.
- Capture mobile/desktop PageSpeed before/after under comparable conditions. Build compilation and unit tests do not certify Core Web Vitals or Google ranking.
- Confirm one CMS edit invalidates public cache. See public cache and site settings tags; never cache per-user leads, sessions or offer-claim decisions.

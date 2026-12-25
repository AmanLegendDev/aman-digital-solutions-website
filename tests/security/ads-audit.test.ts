import assert from "node:assert/strict";
import test from "node:test";
import { safeAnalyticsPath, safeAnalyticsReferrer } from "../../lib/analytics/privacy";
import { sanitizeBlogContent } from "../../lib/security/sanitize-blog-html";
import { safeJsonLd, siteUrl } from "../../lib/seo/site-url";
import { serviceQuoteLink } from "../../lib/services/quote-link";
import { getOfferLifecycleStatus } from "../../lib/offers/status";
import { offerHasCapacity, offerConfirmationFilter } from "../../lib/offers/capacity";

test("analytics allows public content but rejects private and unknown paths", () => {
  assert.equal(safeAnalyticsPath("/services/web-development?utm_source=demo"), "/services/web-development");
  assert.equal(safeAnalyticsPath("/blog/article/#heading"), "/blog/article");
  for (const path of ["/bill/example", "/admin", "/api/test", "/login", "/%62ill/example", "//example.com", "/unknown"]) {
    assert.equal(safeAnalyticsPath(path), undefined);
  }
});

test("analytics removes referrer paths, tokens and credentials", () => {
  assert.equal(safeAnalyticsReferrer("https://example.com/bill/token?foo=secret"), "https://example.com");
  assert.equal(safeAnalyticsReferrer("javascript:alert(1)"), undefined);
});

test("article repairs obsolete internal links without removing sponsored qualifiers", () => {
  const { html } = sanitizeBlogContent(
    '<h1>Title</h1><a href="https://www.amandigitalsolutions.com/projects/gr-pest-control?tag=1#work" rel="nofollow">Work</a><a href="/services" rel="sponsored nofollow">Sponsored</a><a href="https://amandigitalsolutions.com.evil.test" rel="nofollow">External</a>',
    { article: true },
  );
  assert.match(html, /<h2>Title<\/h2>/);
  assert.match(html, /href="\/projects\/gr-pests-control\?tag=1#work">Work/);
  assert.match(html, /rel="sponsored nofollow"/);
  assert.match(html, /rel="nofollow noopener noreferrer"/);
});

test("canonical origin and JSON-LD script escaping are deterministic", () => {
  assert.equal(siteUrl("/services"), "https://www.amandigitalsolutions.com/services");
  assert.throws(() => siteUrl("//example.com"));
  const json = safeJsonLd({ name: "</script><script>alert(1)</script>" });
  assert.ok(!json.includes("<"));
  assert.equal(JSON.parse(json).name, "</script><script>alert(1)</script>");
});

test("service CTA preserves offer and external destinations", () => {
  assert.equal(serviceQuoteLink("/start-a-project", "web-development"), "/start-a-project?service=web-development");
  assert.equal(serviceQuoteLink("/start-a-project?offer=campaign", "web"), "/start-a-project?offer=campaign");
  assert.equal(serviceQuoteLink("https://example.com", "web"), "https://example.com");
});

test("offer availability is exclusive at end and capacity is based on confirmed count", () => {
  const startDate = new Date("2026-12-01T00:00:00Z");
  const endDate = new Date("2027-01-01T00:00:00Z");
  const offer = { startDate, endDate, published: true };
  assert.equal(getOfferLifecycleStatus(offer, startDate), "active");
  assert.equal(getOfferLifecycleStatus(offer, endDate), "expired");
  assert.equal(offerHasCapacity({ isClaimLimitEnabled: true, claimedCount: 2, claimLimit: 2 }), false);
  assert.equal(offerHasCapacity({ isClaimLimitEnabled: true, claimedCount: 1, claimLimit: 2 }), true);
  assert.equal(offerHasCapacity({ isClaimLimitEnabled: true }), false);
  assert.deepEqual(offerConfirmationFilter("id", startDate).endDate, { $gt: startDate });
});

import { notificationRetryFilter, notificationReminderKey } from "../../lib/admin/lead-notifications";

test("notification retries only claim failed or stale pending attempts", () => {
  const now = new Date("2026-12-26T01:00:00Z");
  const filter = notificationRetryFilter("example", now);
  assert.equal(filter._id, "example");
  assert.equal(filter.$or[0].notificationUpdatedAt.$lte.getTime(), now.getTime() - 30000);
  assert.equal(filter.$or[1].notificationUpdatedAt.$lte.getTime(), now.getTime() - 300000);
  assert.equal(notificationReminderKey("booking", "example"), notificationReminderKey("booking", "example"));
  assert.notEqual(notificationReminderKey("booking", "example"), notificationReminderKey("inquiry", "example"));
});

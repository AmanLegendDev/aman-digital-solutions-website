import assert from "node:assert/strict";
import test from "node:test";
import { buildOpportunityInsights, optionalRows, metricChange, type MetricRow } from "../../lib/google-search-console/report-analysis";

const row = (dimension: string, clicks: number): MetricRow => ({ dimension, clicks, impressions: 100, ctr: clicks / 100, position: 8 });

test("missing current pages are not falsely reported as a 100% decline", () => {
  const result = buildOpportunityInsights([], [row("/observed", 0)], [], [row("/omitted", 5), row("/observed", 5)]);
  assert.deepEqual(result.decliningPages.map(r => [r.dimension, r.changePercent]), [["/observed", -100]]);
});

test("opportunities distinguish a measured zero prior clicks from missing history", () => {
  const result = buildOpportunityInsights([row("new", 1), row("known", 1)], [row("/new", 1)], [row("known", 0)], []);
  assert.equal(result.keywordOpportunities.find(r => r.dimension === "new")?.previousClicks, null);
  assert.equal(result.keywordOpportunities.find(r => r.dimension === "known")?.previousClicks, 0);
  assert.equal(result.pageOpportunities[0].previousClicks, null);
  assert.equal(metricChange(1, 0), null);
});

test("optional report failure does not discard successful sections", async () => {
  const unavailable: string[] = [];
  const [failed, succeeded, empty] = await Promise.all([
    optionalRows("Pages", Promise.reject(new Error("provider failed")), unavailable),
    optionalRows("Queries", Promise.resolve([{ clicks: 3 }]), unavailable),
    optionalRows("Devices", Promise.resolve([]), unavailable),
  ]);
  assert.deepEqual(failed, []);
  assert.deepEqual(succeeded, [{ clicks: 3 }]);
  assert.deepEqual(empty, []);
  assert.deepEqual(unavailable, ["Pages"]);
});

import assert from "node:assert/strict";
import test from "node:test";

import { buildSearchConsoleCsv, type SearchConsoleExportReport } from "../../lib/google-search-console/export-csv";

const report: SearchConsoleExportReport = {
  property: "sc-domain:example.com",
  range: { startDate: "2026-11-01", endDate: "2026-11-28", previousStart: "2026-10-04", previousEnd: "2026-10-31", comparisonAvailable: true },
  totals: { clicks: 13, impressions: 1242, ctr: 0.0105, position: 40.8 },
  comparison: {
    previousTotals: { clicks: 8, impressions: 745, ctr: 0.0107, position: 40.4 },
    clicksChangePercent: 62.5,
    impressionsChangePercent: 66.5,
    ctrChangePoints: -0.02,
    positionChange: 0.4,
  },
  daily: [{ date: "2026-11-01", clicks: 1, impressions: 30, ctr: 1 / 30, position: 12 }],
  queries: [{ dimension: "=HYPERLINK(1)", clicks: 0, impressions: 1, ctr: 0, position: 80 }],
  pages: [],
  countries: [],
  devices: [{ dimension: "MOBILE", clicks: 1, impressions: 20, ctr: 0.05, position: 8 }],
  searchAppearance: [],
  insights: {
    keywordOpportunities: [],
    pageOpportunities: [],
    decliningPages: [{ dimension: "/declining", clicks: 0, impressions: 10, ctr: 0, position: 90, previousClicks: 5, changePercent: -100 }],
    cannibalizationCandidates: [{ query: "example", page: "https://example.com/", clicks: 0, impressions: 10, ctr: 0, position: 12 }],
  },
  rowCoverage: {
    queries: { returned: 1, mayBeTruncated: false },
    pages: { returned: 0, mayBeTruncated: false },
    queryPagePairs: { returned: 1, mayBeTruncated: false },
  },
  filterOptions: { countries: ["ind"], devices: ["MOBILE"] },
  limitations: { rowLimit: 25000, dataState: "final", note: "Anonymized queries may be omitted." },
};

function parseCsvLine(line: string) {
  const cells: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(value);
      value = "";
    } else {
      value += char;
    }
  }
  cells.push(value);
  return cells;
}

test("exports one consistent CSV header and fixed-width rows", () => {
  const csv = buildSearchConsoleCsv(report, { country: "", device: "" }, new Date("2026-12-13T10:00:00.000Z"));
  const lines = csv.replace(/^\uFEFF/, "").trimEnd().split("\r\n");
  const header = parseCsvLine(lines[0]);

  assert.equal(header.length, 12);
  assert.equal(lines.filter((line) => line.startsWith('"record_type"')).length, 1);
  assert.ok(lines.every((line) => parseCsvLine(line).length === header.length));
});

test("includes totals, comparison, selected filters, coverage and empty sections", () => {
  const csv = buildSearchConsoleCsv(report, { country: "ind", device: "MOBILE" }, new Date("2026-12-13T10:00:00.000Z"));
  assert.match(csv, /current_period_totals/);
  assert.match(csv, /previous_period_totals/);
  assert.match(csv, /selected_country_filter/);
  assert.match(csv, /selected_device_filter/);
  assert.match(csv, /query_rows_returned/);
  assert.match(csv, /empty_section/);
  assert.match(csv, /search_appearance/);
  assert.match(csv, /query_page_candidates/);
});

test("neutralizes spreadsheet formulas and preserves query/page candidate columns", () => {
  const csv = buildSearchConsoleCsv(report, { country: "", device: "" });
  assert.match(csv, /'=HYPERLINK\(1\)/);
  assert.match(csv, /"5","-100"/);
  assert.match(csv, /"example","https:\/\/example.com\//);
});

test("CSV distinguishes unavailable data, unrequested analysis and missing comparison", () => {
  const partial: SearchConsoleExportReport = {
    ...report,
    unavailable: ["Pages", "Previous pages"],
    insights: { ...report.insights, decliningPages: [], cannibalizationCandidates: [], keywordOpportunities: [{ dimension: "new", clicks: 1, impressions: 100, ctr: 0.01, position: 8, previousClicks: null }] },
    rowCoverage: { ...report.rowCoverage, queryPagePairs: { returned: 0, mayBeTruncated: false, loaded: false } },
  };
  const rows = buildSearchConsoleCsv(partial, { country: "", device: "" }).replace(/^\uFEFF/, "").trimEnd().split("\r\n").map(parseCsvLine);
  assert.ok(rows.some(r => r[0] === "unavailable_section" && r[1] === "pages"));
  assert.ok(rows.some(r => r[0] === "unavailable_section" && r[1] === "declining_pages"));
  assert.ok(rows.some(r => r[0] === "not_loaded_section" && r[1] === "query_page_candidates"));
  assert.equal(rows.find(r => r[1] === "keyword_opportunities")?.[9], "");
});

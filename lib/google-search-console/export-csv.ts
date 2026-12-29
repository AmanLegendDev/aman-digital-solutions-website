export type SearchConsoleMetricRow = {
  dimension: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type SearchConsoleExportReport = {
  property: string;
  range: {
    startDate: string;
    endDate: string;
    previousStart: string;
    previousEnd: string;
    comparisonAvailable?: boolean;
  };
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  comparison: null | {
    previousTotals: { clicks: number; impressions: number; ctr: number; position: number };
    clicksChangePercent: number | null;
    impressionsChangePercent: number | null;
    ctrChangePoints: number | null;
    positionChange: number | null;
  };
  daily: Array<{ date: string; clicks: number; impressions: number; ctr: number; position: number }>;
  queries: SearchConsoleMetricRow[];
  pages: SearchConsoleMetricRow[];
  countries: SearchConsoleMetricRow[];
  devices: SearchConsoleMetricRow[];
  searchAppearance: SearchConsoleMetricRow[];
  insights: {
    keywordOpportunities: Array<SearchConsoleMetricRow & { previousClicks?: number | null; clicksChangePercent?: number | null }>;
    pageOpportunities: Array<SearchConsoleMetricRow & { previousClicks?: number | null; clicksChangePercent?: number | null }>;
    decliningPages: Array<SearchConsoleMetricRow & { previousClicks: number; changePercent: number }>;
    cannibalizationCandidates: Array<{ query: string; page: string; clicks: number; impressions: number; ctr: number; position: number }>;
  };
  rowCoverage: {
    queries: { returned: number; mayBeTruncated: boolean };
    pages: { returned: number; mayBeTruncated: boolean };
    queryPagePairs: { returned: number; mayBeTruncated: boolean; loaded?: boolean };
  };
  filterOptions: { countries: string[]; devices: string[] };
  unavailable?: string[];
  limitations: { rowLimit: number; dataState: string; note: string };
};

export type SearchConsoleExportFilters = {
  country: string;
  device: string;
};

const CSV_COLUMNS = [
  "record_type",
  "section",
  "dimension",
  "query",
  "page",
  "clicks",
  "impressions",
  "ctr",
  "average_position",
  "previous_clicks",
  "change_percent",
  "details",
] as const;

function csvCell(value: unknown) {
  const text =
    value == null
      ? ""
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  const safe =
    typeof value === "string" && /^[\s]*[=+@-]/.test(text)
      ? "'" + text
      : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function buildSearchConsoleCsv(
  report: SearchConsoleExportReport,
  filters: SearchConsoleExportFilters,
  exportedAt = new Date()
) {
  const rows: unknown[][] = [Array.from(CSV_COLUMNS)];

  const addRow = (values: unknown[]) => {
    rows.push(
      Array.from({ length: CSV_COLUMNS.length }, (_, index) => values[index] ?? "")
    );
  };

  const addMetadata = (key: string, value: unknown) => {
    addRow(["metadata", key, "", "", "", "", "", "", "", "", "", value]);
  };

  const addMetricSection = (
    section: string,
    items: Array<{
      dimension: string;
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
      previousClicks?: number | null;
      changePercent?: number | null;
      clicksChangePercent?: number | null;
    }>
  ) => {
    const dependencies: Record<string, string[]> = {
      daily_performance: ["Daily performance"],
      queries: ["Queries"],
      pages: ["Pages"],
      countries: ["Countries"],
      devices: ["Devices"],
      search_appearance: ["Search appearance"],
      keyword_opportunities: ["Queries"],
      page_ctr_opportunities: ["Pages"],
      declining_pages: ["Pages", "Previous pages"],
    };
    if (dependencies[section]?.some((name) => report.unavailable?.includes(name))) {
      addRow(["unavailable_section", section, "", "", "", "", "", "", "", "", "", "Report section unavailable; missing data is not zero traffic."]);
      return;
    }
    if (!items.length) {
      addRow(["empty_section", section, "", "", "", "", "", "", "", "", "", "No rows returned for this date range."]);
      return;
    }

    for (const item of items) {
      addRow([
        "data",
        section,
        item.dimension,
        "",
        "",
        item.clicks,
        item.impressions,
        item.ctr,
        item.position,
        item.previousClicks,
        item.changePercent ?? item.clicksChangePercent,
        "",
      ]);
    }
  };

  addMetadata("property", report.property);
  addMetadata("start_date", report.range.startDate);
  addMetadata("end_date", report.range.endDate);
  addMetadata("previous_period_start", report.range.previousStart);
  addMetadata("previous_period_end", report.range.previousEnd);
  addMetadata("comparison_available", report.range.comparisonAvailable ?? Boolean(report.comparison));
  addMetadata("selected_country_filter", filters.country || "ALL");
  addMetadata("selected_device_filter", filters.device || "ALL");
  addMetadata("exported_at", exportedAt.toISOString());
  addMetadata("data_state", report.limitations.dataState);
  addMetadata("api_row_limit_per_dimension", report.limitations.rowLimit);
  addMetadata("api_limitations", report.limitations.note);
  addMetadata("unavailable_sections", report.unavailable ?? []);
  addMetadata("query_page_pairs_loaded", report.rowCoverage.queryPagePairs.loaded ?? null);
  addMetadata("available_country_filters", report.filterOptions.countries);
  addMetadata("available_device_filters", report.filterOptions.devices);

  addRow([
    "summary",
    "current_period_totals",
    "",
    "",
    "",
    report.totals.clicks,
    report.totals.impressions,
    report.totals.ctr,
    report.totals.position,
    "",
    "",
    "Weighted Search Console totals for the selected range.",
  ]);

  if (report.comparison) {
    addRow([
      "comparison",
      "previous_period_totals",
      "",
      "",
      "",
      report.comparison.previousTotals.clicks,
      report.comparison.previousTotals.impressions,
      report.comparison.previousTotals.ctr,
      report.comparison.previousTotals.position,
      "",
      "",
      {
        clicksChangePercent: report.comparison.clicksChangePercent,
        impressionsChangePercent: report.comparison.impressionsChangePercent,
        ctrChangePoints: report.comparison.ctrChangePoints,
        positionChange: report.comparison.positionChange,
      },
    ]);
  } else {
    addRow(["empty_section", "previous_period_comparison", "", "", "", "", "", "", "", "", "", "Comparison unavailable for this date range."]);
  }

  addMetricSection(
    "daily_performance",
    report.daily.map((row) => ({ ...row, dimension: row.date }))
  );
  addMetricSection("queries", report.queries);
  addMetricSection("pages", report.pages);
  addMetricSection("countries", report.countries);
  addMetricSection("devices", report.devices);
  addMetricSection("search_appearance", report.searchAppearance);
  addMetricSection("keyword_opportunities", report.insights.keywordOpportunities);
  addMetricSection("page_ctr_opportunities", report.insights.pageOpportunities);
  addMetricSection("declining_pages", report.insights.decliningPages);

  if (report.rowCoverage.queryPagePairs.loaded === false) {
    addRow(["not_loaded_section", "query_page_candidates", "", "", "", "", "", "", "", "", "", "Detailed analysis was not requested."]);
  } else if (report.insights.cannibalizationCandidates.length) {
    for (const row of report.insights.cannibalizationCandidates) {
      addRow([
        "data",
        "query_page_candidates",
        "",
        row.query,
        row.page,
        row.clicks,
        row.impressions,
        row.ctr,
        row.position,
        "",
        "",
        "Review signal only; not proof of keyword cannibalisation.",
      ]);
    }
  } else {
    addRow(["empty_section", "query_page_candidates", "", "", "", "", "", "", "", "", "", "No candidates returned for this date range."]);
  }

  addMetadata("query_rows_returned", report.unavailable?.includes("Queries") ? null : report.rowCoverage.queries.returned);
  addMetadata("query_rows_may_be_truncated", report.rowCoverage.queries.mayBeTruncated);
  addMetadata("page_rows_returned", report.unavailable?.includes("Pages") ? null : report.rowCoverage.pages.returned);
  addMetadata("page_rows_may_be_truncated", report.rowCoverage.pages.mayBeTruncated);
  addMetadata("query_page_pairs_returned", report.rowCoverage.queryPagePairs.loaded === false ? null : report.rowCoverage.queryPagePairs.returned);
  addMetadata("query_page_pairs_may_be_truncated", report.rowCoverage.queryPagePairs.mayBeTruncated);

  return (
    "\uFEFF" +
    rows.map((row) => row.map(csvCell).join(",")).join("\r\n") +
    "\r\n"
  );
}

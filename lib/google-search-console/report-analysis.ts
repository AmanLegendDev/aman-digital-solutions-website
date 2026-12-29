import type { GscApiRow } from "../google-search-console";

export function rowsWithDimension(rows: GscApiRow[]) {
  return rows.map((row) => ({
    dimension: row.keys?.[0] ?? "(not set)",
    clicks: Number(row.clicks ?? 0),
    impressions: Number(row.impressions ?? 0),
    ctr: Number(row.ctr ?? 0),
    position: Number(row.position ?? 0),
  }));
}

export type MetricRow = ReturnType<typeof rowsWithDimension>[number];

export function metricChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

/** An omitted Search Console row is not evidence of zero traffic. */
export function buildOpportunityInsights(
  queries: MetricRow[], pages: MetricRow[],
  previousQueries: MetricRow[], previousPages: MetricRow[],
) {
  const currentPageMap = new Map(pages.map((row) => [row.dimension, row]));
  const previousPageMap = new Map(previousPages.map((row) => [row.dimension, row]));
  const previousQueryMap = new Map(previousQueries.map((row) => [row.dimension, row]));
  const compare = (row: MetricRow, previous: MetricRow | undefined) => ({
    ...row,
    previousClicks: previous?.clicks ?? null,
    clicksChangePercent: previous ? metricChange(row.clicks, previous.clicks) : null,
  });

  return {
    decliningPages: previousPages.flatMap((previous) => {
      const current = currentPageMap.get(previous.dimension);
      if (previous.clicks < 1 || !current) return [];
      const change = metricChange(current.clicks, previous.clicks);
      return change !== null && change <= -30
        ? [{ ...current, previousClicks: previous.clicks, changePercent: change }]
        : [];
    }).sort((a, b) => a.changePercent - b.changePercent).slice(0, 20),
    keywordOpportunities: queries
      .filter((row) => row.impressions >= 20 && row.position >= 4 && row.position <= 20 && row.ctr < 0.03)
      .map((row) => compare(row, previousQueryMap.get(row.dimension)))
      .sort((a, b) => b.impressions - a.impressions).slice(0, 25),
    pageOpportunities: pages
      .filter((row) => row.impressions >= 30 && row.position >= 5 && row.position <= 25 && row.ctr < 0.025)
      .map((row) => compare(row, previousPageMap.get(row.dimension)))
      .sort((a, b) => b.impressions - a.impressions).slice(0, 25),
  };
}

export async function optionalRows(
  name: string,
  work: Promise<GscApiRow[]>,
  unavailable: string[],
): Promise<GscApiRow[]> {
  try {
    return await work;
  } catch {
    unavailable.push(name);
    return [];
  }
}

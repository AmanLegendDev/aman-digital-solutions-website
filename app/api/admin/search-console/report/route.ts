import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth";
import { getGscAccessToken, getMetricTotals, queryGsc, type GscApiRow } from "@/lib/google-search-console";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Filter = { dimension: string; expression: string };

function validDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function shiftDate(value: string, days: number) {
  const date = new Date(value + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function rowsWithDimension(rows: GscApiRow[]) {
  return rows.map((row) => ({
    dimension: row.keys?.[0] ?? "(not set)",
    clicks: Number(row.clicks ?? 0),
    impressions: Number(row.impressions ?? 0),
    ctr: Number(row.ctr ?? 0),
    position: Number(row.position ?? 0),
  }));
}

function metricChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

function analyzePairs(queryPageRows: Awaited<ReturnType<typeof queryGsc>>) {
  const queryPagePairs = queryPageRows.map((row) => ({
      query: row.keys?.[0] ?? "",
      page: row.keys?.[1] ?? "",
      clicks: Number(row.clicks ?? 0),
      impressions: Number(row.impressions ?? 0),
      ctr: Number(row.ctr ?? 0),
      position: Number(row.position ?? 0),
    }));
    const queryPageCounts = new Map<string, Set<string>>();
    for (const row of queryPagePairs) {
      if (!row.query || !row.page || row.impressions < 5) continue;
      const key = row.query.toLowerCase();
      if (!queryPageCounts.has(key)) queryPageCounts.set(key, new Set());
      queryPageCounts.get(key)?.add(row.page);
    }
    const cannibalizationCandidates = queryPagePairs
      .filter((row) => row.impressions >= 10 && (queryPageCounts.get(row.query.toLowerCase())?.size ?? 0) > 1)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 30);

  return cannibalizationCandidates;
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const startDate = params.get("startDate");
  const endDate = params.get("endDate");
  const country = params.get("country");
  const device = params.get("device");

  if (!validDate(startDate) || !validDate(endDate) || startDate > endDate) {
    return NextResponse.json({ error: "Choose a real, valid date range." }, { status: 400 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const latestAvailableDate = shiftDate(today, -3);
  if (endDate > latestAvailableDate) {
    return NextResponse.json({ error: "Search Console data can lag. Choose an end date at least three days ago." }, { status: 400 });
  }

  const earliestAllowedDate = shiftDate(latestAvailableDate, -480);
  if (startDate < earliestAllowedDate) {
    return NextResponse.json({ error: "The selected range is older than the supported 16-month Search Console window." }, { status: 400 });
  }

  const filters: Filter[] = [];
  if (country) {
    if (!/^[a-z]{3}$/i.test(country)) return NextResponse.json({ error: "Invalid country filter." }, { status: 400 });
    filters.push({ dimension: "country", expression: country.toLowerCase() });
  }
  if (device) {
    if (!["DESKTOP", "MOBILE", "TABLET"].includes(device)) return NextResponse.json({ error: "Invalid device filter." }, { status: 400 });
    filters.push({ dimension: "device", expression: device });
  }

  try {
    const accessToken = await getGscAccessToken();
    if (params.get("pairsOnly") === "1") {
      const rows = await queryGsc(accessToken, startDate, endDate, ["query", "page"], filters, 25000);
      return NextResponse.json({
        success: true,
        candidates: analyzePairs(rows),
        coverage: { returned: rows.length, mayBeTruncated: rows.length >= 25000 },
      }, { headers: { "Cache-Control": "no-store" } });
    }
    // Optional sections may fail independently. Never represent a failed
    // comparison or appearance query as measured zero traffic.
    const unavailable: string[] = [];
    async function optional(name: string, work: ReturnType<typeof queryGsc>) {
      try { return await work; } catch { unavailable.push(name); return []; }
    }
    const periodDays = Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1;
    const previousEnd = shiftDate(startDate, -1);
    const previousStart = shiftDate(previousEnd, -(periodDays - 1));
    const canCompare = previousStart >= earliestAllowedDate;

    const [
      totalRows, dailyRows, queryRows, pageRows, countryRows, deviceRows,
      appearanceRows, availableCountryRows, availableDeviceRows,
      previousTotalRows, previousQueryRows, previousPageRows,
    ] = await Promise.all([
      queryGsc(accessToken, startDate, endDate, [], filters, 1),
      queryGsc(accessToken, startDate, endDate, ["date"], filters, 1000),
      queryGsc(accessToken, startDate, endDate, ["query"], filters, 25000),
      queryGsc(accessToken, startDate, endDate, ["page"], filters, 25000),
      queryGsc(accessToken, startDate, endDate, ["country"], filters, 25000),
      queryGsc(accessToken, startDate, endDate, ["device"], filters, 1000),
      optional("Search appearance", queryGsc(accessToken, startDate, endDate, ["searchAppearance"], filters, 1000)),
      queryGsc(accessToken, startDate, endDate, ["country"], [], 25000),
      queryGsc(accessToken, startDate, endDate, ["device"], [], 1000),
      canCompare ? optional("Previous totals", queryGsc(accessToken, previousStart, previousEnd, [], filters, 1)) : Promise.resolve([]),
      canCompare ? optional("Previous queries", queryGsc(accessToken, previousStart, previousEnd, ["query"], filters, 25000)) : Promise.resolve([]),
      canCompare ? optional("Previous pages", queryGsc(accessToken, previousStart, previousEnd, ["page"], filters, 25000)) : Promise.resolve([]),
    ]);

    const totals = getMetricTotals(totalRows);
    const previousTotals = canCompare && !unavailable.includes("Previous totals") ? getMetricTotals(previousTotalRows) : null;
    const pages = rowsWithDimension(pageRows);
    const queries = rowsWithDimension(queryRows);
    const previousQueries = rowsWithDimension(previousQueryRows);
    const previousPages = rowsWithDimension(previousPageRows);

    const currentPageMap = new Map(pages.map((row) => [row.dimension, row]));
    const previousPageMap = new Map(previousPages.map((row) => [row.dimension, row]));
    const decliningPages = previousPages.flatMap((previous) => {
      if (previous.clicks < 1) return [];
      const current = currentPageMap.get(previous.dimension);
      const currentClicks = current?.clicks ?? 0;
      const change = metricChange(currentClicks, previous.clicks);
      return change !== null && change <= -30
        ? [{ ...(current ?? { dimension: previous.dimension, clicks: 0, impressions: 0, ctr: 0, position: 0 }), previousClicks: previous.clicks, changePercent: change }]
        : [];
    }).sort((a, b) => a.changePercent - b.changePercent).slice(0, 20);

    const previousQueryMap = new Map(previousQueries.map((row) => [row.dimension.toLowerCase(), row]));
    const keywordOpportunities = queries
      .filter((row) => row.impressions >= 20 && row.position >= 4 && row.position <= 20 && row.ctr < 0.03)
      .map((row) => {
        const previous = previousQueryMap.get(row.dimension.toLowerCase());
        return { ...row, previousClicks: previous?.clicks ?? 0, clicksChangePercent: previous ? metricChange(row.clicks, previous.clicks) : null };
      })
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 25);

    const pageOpportunities = pages
      .filter((row) => row.impressions >= 30 && row.position >= 5 && row.position <= 25 && row.ctr < 0.025)
      .map((row) => {
        const previous = previousPageMap.get(row.dimension);
        return { ...row, previousClicks: previous?.clicks ?? 0, clicksChangePercent: previous ? metricChange(row.clicks, previous.clicks) : null };
      })
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 25);

    const daily = rowsWithDimension(dailyRows).map((row) => ({
      date: row.dimension,
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: row.position,
    })).sort((a, b) => a.date.localeCompare(b.date));

    const rowLimit = 25000;
    const rowCoverage = {
      queries: { returned: queryRows.length, mayBeTruncated: queryRows.length >= rowLimit },
      pages: { returned: pageRows.length, mayBeTruncated: pageRows.length >= rowLimit },
      queryPagePairs: { returned: 0, mayBeTruncated: false, loaded: false },
    };

    return NextResponse.json({
      success: true,
      property: "sc-domain:amandigitalsolutions.com",
      filters: { country: country ?? "", device: device ?? "" },
      range: { startDate, endDate, previousStart, previousEnd, comparisonAvailable: previousTotals !== null },
      totals,
      comparison: previousTotals ? {
        previousTotals,
        clicksChangePercent: metricChange(totals.clicks, previousTotals.clicks),
        impressionsChangePercent: metricChange(totals.impressions, previousTotals.impressions),
        ctrChangePoints: (totals.ctr - previousTotals.ctr) * 100,
        positionChange: totals.position - previousTotals.position,
      } : null,
      daily,
      queries,
      pages,
      countries: rowsWithDimension(countryRows),
      devices: rowsWithDimension(deviceRows),
      filterOptions: {
        countries: rowsWithDimension(availableCountryRows).map((row) => row.dimension),
        devices: rowsWithDimension(availableDeviceRows).map((row) => row.dimension),
      },
      searchAppearance: rowsWithDimension(appearanceRows),
      insights: { keywordOpportunities, pageOpportunities, decliningPages, cannibalizationCandidates: [] },
      rowCoverage,
      unavailable,
      limitations: {
        rowLimit,
        dataState: "final",
        note: "Search Console may omit anonymized or low-volume queries. The API returns a bounded, relevance-ordered sample rather than every possible search term. A full row count does not prove completeness.",
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Search Console data.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

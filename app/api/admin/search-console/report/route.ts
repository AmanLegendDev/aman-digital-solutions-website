import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth";
import { getGscAccessToken, getMetricTotals, queryGsc, type GscApiRow } from "@/lib/google-search-console";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T00:00:00Z")));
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
    return NextResponse.json({ error: "Choose a valid date range." }, { status: 400 });
  }
  const latestAvailableDate = shiftDate(new Date().toISOString().slice(0, 10), -3);
  if (endDate > latestAvailableDate) {
    return NextResponse.json({ error: "Search Console data can lag. Choose an end date at least three days ago." }, { status: 400 });
  }
  const earliestAllowedDate = shiftDate(endDate, -480);
  if (startDate < earliestAllowedDate) {
    return NextResponse.json({ error: "The selected range is older than the supported 16-month Search Console window." }, { status: 400 });
  }

  const filters: Array<{ dimension: string; expression: string }> = [];
  if (country && /^[a-z]{3}$/i.test(country)) filters.push({ dimension: "country", expression: country.toLowerCase() });
  if (device && ["DESKTOP", "MOBILE", "TABLET"].includes(device)) filters.push({ dimension: "device", expression: device });

  try {
    const accessToken = await getGscAccessToken();
    const previousDays = Math.max(1, Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86400000) + 1);
    const previousEnd = shiftDate(startDate, -1);
    const previousStart = shiftDate(previousEnd, -(previousDays - 1));

    const canCompare = previousStart >= earliestAllowedDate;
    const [totalRows, dailyRows, queryRows, pageRows, countryRows, deviceRows, appearanceRows, previousPages] = await Promise.all([
      queryGsc(accessToken, startDate, endDate, [], filters, 1),
      queryGsc(accessToken, startDate, endDate, ["date"], filters, 1000),
      queryGsc(accessToken, startDate, endDate, ["query"], filters, 25000),
      queryGsc(accessToken, startDate, endDate, ["page"], filters, 25000),
      queryGsc(accessToken, startDate, endDate, ["country"], [], 25000),
      queryGsc(accessToken, startDate, endDate, ["device"], [], 1000),
      queryGsc(accessToken, startDate, endDate, ["searchAppearance"], [], 1000),
      canCompare ? queryGsc(accessToken, previousStart, previousEnd, ["page"], filters, 25000) : Promise.resolve([]),
    ]);

    const pages = rowsWithDimension(pageRows);
    const queries = rowsWithDimension(queryRows);
    const currentPageMap = new Map(pages.map((row) => [row.dimension, row]));
    const decliningPages = rowsWithDimension(previousPages).flatMap((previous) => {
      if (previous.clicks < 5) return [];
      const current = currentPageMap.get(previous.dimension);
      const currentClicks = current?.clicks ?? 0;
      const change = ((currentClicks - previous.clicks) / previous.clicks) * 100;
      return change <= -30
        ? [{ ...(current ?? { dimension: previous.dimension, clicks: 0, impressions: 0, ctr: 0, position: 0 }), previousClicks: previous.clicks, changePercent: change }]
        : [];
    }).sort((a, b) => a.changePercent - b.changePercent).slice(0, 12);

    const keywordOpportunities = queries
      .filter((row) => row.impressions >= 20 && row.position >= 4 && row.position <= 20 && row.ctr < 0.03)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 15);

    const pageOpportunities = pages
      .filter((row) => row.impressions >= 30 && row.position >= 5 && row.position <= 25 && row.ctr < 0.025)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 12);

    return NextResponse.json({
      success: true,
      property: "sc-domain:amandigitalsolutions.com",
      range: { startDate, endDate, previousStart, previousEnd },
      totals: getMetricTotals(totalRows),
      daily: rowsWithDimension(dailyRows).map((row) => ({ date: row.dimension, ...row })).sort((a, b) => a.date.localeCompare(b.date)),
      queries,
      pages,
      countries: rowsWithDimension(countryRows),
      devices: rowsWithDimension(deviceRows),
      searchAppearance: rowsWithDimension(appearanceRows),
      insights: { keywordOpportunities, pageOpportunities, decliningPages },
      limitations: {
        rowLimit: 25000,
        dataState: "final",
        note: "Search Console may omit anonymized or low-volume queries. The API returns a bounded set of rows, not every possible search term.",
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Search Console data.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

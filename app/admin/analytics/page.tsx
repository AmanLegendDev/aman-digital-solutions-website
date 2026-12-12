
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Download,
  Eye,
  Globe2,
  MousePointerClick,
  RefreshCw,
  Route,
  Users,
  UserRoundSearch,
} from "lucide-react";

type AnalyticsData = {
  success: boolean;
  range: { from: string; to: string };
  retentionDays: number;
  totals: { pageViews: number; visitors: number; sessions: number; enquiries: number };
  daily: { date: string; pageViews: number; visitors: number }[];
  topPages: { pagePath: string; views: number; visitors: number }[];
  events: { eventName: string; count: number; visitors: number }[];
  topSources: { source: string; medium: string; visitors: number; sessions: number }[];
  newReturning: { newVisitors: number; returningVisitors: number };
  sessionMetrics: {
    sessions: number;
    averageObservedDurationSeconds: number;
    sessionsWithMultiplePageViews: number;
    sessionsWithTenSecondSpan: number;
  };
  funnel: { step: string; eventName: string; count: number; visitors: number }[];
  pageEngagement: {
    pagePath: string;
    activeSeconds: number;
    eventCount: number;
    visitors: number;
    averageSecondsPerRecordedVisit: number;
  }[];
  conversionPages: { pagePath: string; enquiries: number; visitors: number }[];
  landingPages: { pagePath: string; sessions: number; visitors: number }[];
  exitPages: { pagePath: string; sessions: number; visitors: number }[];
  scrollDepth: { percentScrolled: number; events: number; visitors: number; pages: number }[];
  contentViews: { type: string; slug: string; views: number; visitors: number }[];
  comparison: {
    available: boolean;
    from: string | null;
    to: string | null;
    totals: { pageViews: number; visitors: number; sessions: number; enquiries: number } | null;
  };
};

function localDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function localDateStart(value: string) {
  return new Date(value + "T00:00:00").toISOString();
}

function localDateEnd(value: string) {
  return new Date(value + "T23:59:59.999").toISOString();
}

function formatNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("en-IN") : "0";
}

function formatDuration(seconds: number) {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;
  return minutes ? minutes + "m " + remaining + "s" : remaining + "s";
}

function isMetricTotals(value: unknown): value is {
  pageViews: number;
  visitors: number;
  sessions: number;
  enquiries: number;
} {
  if (!value || typeof value !== "object") return false;

  const totals = value as Record<string, unknown>;
  const keys = ["pageViews", "visitors", "sessions", "enquiries"];

  return keys.every(
    (key) => typeof totals[key] === "number" && Number.isFinite(totals[key])
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: number;
  detail: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-[#FFC400]/15 bg-[#11161C] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-white/55">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[0.08] text-[#FFC400]">
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-4 text-3xl font-black tabular-nums text-white">
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-[11px] text-white/35">{detail}</p>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const today = useMemo(() => new Date(), []);
  const [from, setFrom] = useState(
    localDateValue(new Date(today.getTime() - 29 * 86400000))
  );
  const [to, setTo] = useState(localDateValue(today));
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({
        from: localDateStart(from),
        to: localDateEnd(to),
      });

      const response = await fetch(
        "/api/admin/analytics?" + query.toString(),
        {
          cache: "no-store",
          credentials: "same-origin",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to load analytics.");
      }

      setData(result as AnalyticsData);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to load analytics."
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxViews = Math.max(
    1,
    ...(data?.daily.map((day) => Number(day.pageViews) || 0) ?? [1])
  );

  const exportUrl = data
    ? "/api/admin/analytics/export?" +
      new URLSearchParams({
        from: localDateStart(from),
        to: localDateEnd(to),
      }).toString()
    : "#";

  const validComparison =
    data?.comparison?.available === true &&
    isMetricTotals(data.comparison.totals) &&
    isMetricTotals(data.totals);

  return (
    <main className="space-y-7">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">
            Aman Digital Solutions / Insights
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Visitor analytics
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/45">
            First-party website activity from visitors who explicitly enabled
            analytics cookies.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[10px] text-white/45">
            From
            <input
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
              className="mt-1 block rounded-lg border border-white/10 bg-[#11161C] px-3 py-2 text-xs text-white"
            />
          </label>

          <label className="text-[10px] text-white/45">
            To
            <input
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
              className="mt-1 block rounded-lg border border-white/10 bg-[#11161C] px-3 py-2 text-xs text-white"
            />
          </label>

          <Link
            href="/admin/analytics/visitors"
            className="inline-flex h-[37px] items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-semibold text-white/75 transition hover:border-[#FFC400]/35 hover:text-[#FFE18A]"
          >
            <UserRoundSearch size={13} /> Visitors
          </Link>

          <a
            href={exportUrl}
            aria-disabled={!data}
            className={
              "inline-flex h-[37px] items-center gap-2 rounded-lg border border-[#FFC400]/30 bg-[#FFC400]/10 px-3 text-xs font-semibold text-[#FFE18A] transition hover:bg-[#FFC400]/15 " +
              (!data ? "pointer-events-none opacity-50" : "")
            }
          >
            <Download size={13} /> Export report
          </a>

          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex h-[37px] items-center gap-2 rounded-lg border border-[#FFC400]/25 bg-[#FFC400]/10 px-3 text-xs font-semibold text-[#FFE18A] transition hover:bg-[#FFC400]/15 disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </header>

      <div className="flex items-start gap-3 rounded-xl border border-sky-400/15 bg-sky-400/[0.05] p-4 text-xs leading-5 text-sky-100/70">
        <CalendarDays size={16} className="mt-0.5 shrink-0 text-sky-300" />
        <p>
          Consent-based analytics only. Visitors who decline or have not
          selected analytics cookies are excluded. Event records are retained
          for 180 days. No raw IP address, full user-agent, form contents or
          contact details are stored. Visitor labels are manually assigned
          admin-only notes and do not identify visitors automatically.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-2xl border border-white/10 bg-[#11161C] p-10 text-center text-sm text-white/45">
          Loading analytics…
        </div>
      ) : data ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Unique visitors"
              value={data.totals.visitors}
              detail="Consented anonymous browser IDs"
              icon={Users}
            />
            <MetricCard
              label="Page views"
              value={data.totals.pageViews}
              detail="Recorded page_view events"
              icon={Eye}
            />
            <MetricCard
              label="Sessions"
              value={data.totals.sessions}
              detail="30-minute inactivity sessions"
              icon={Activity}
            />
            <MetricCard
              label="Enquiry conversions"
              value={data.totals.enquiries}
              detail="Successful enquiry events received"
              icon={MousePointerClick}
            />
          </section>

          <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-white">Period comparison</h2>
                <p className="mt-1 text-xs text-white/35">
                  Selected period vs the immediately preceding equal-length
                  period
                </p>
              </div>

              {data.comparison.available &&
              data.comparison.from &&
              data.comparison.to ? (
                <span className="text-[10px] text-white/35">
                  {new Date(data.comparison.from).toLocaleDateString("en-IN")}{" "}
                  –{" "}
                  {new Date(data.comparison.to).toLocaleDateString("en-IN")}
                </span>
              ) : (
                <span className="text-[10px] text-white/35">
                  Previous period outside 180-day retention
                </span>
              )}
            </div>

            {validComparison ? (
              <div className="grid gap-3 sm:grid-cols-4">
                {(
                  [
                    [
                      "Visitors",
                      data.totals.visitors,
                      data.comparison.totals!.visitors,
                    ],
                    [
                      "Page views",
                      data.totals.pageViews,
                      data.comparison.totals!.pageViews,
                    ],
                    [
                      "Sessions",
                      data.totals.sessions,
                      data.comparison.totals!.sessions,
                    ],
                    [
                      "Enquiries",
                      data.totals.enquiries,
                      data.comparison.totals!.enquiries,
                    ],
                  ] as const
                ).map(([label, currentValue, previousValue]) => {
                  const delta =
                    previousValue > 0
                      ? ((currentValue - previousValue) / previousValue) *
                        100
                      : null;

                  return (
                    <div
                      key={label}
                      className="rounded-xl border border-white/[.06] bg-white/[.02] p-3"
                    >
                      <p className="text-[10px] text-white/40">{label}</p>
                      <p className="mt-2 text-lg font-bold tabular-nums text-white">
                        {formatNumber(currentValue)}
                      </p>
                      <p
                        className={
                          "mt-1 text-[10px] " +
                          (delta === null
                            ? "text-white/35"
                            : delta >= 0
                              ? "text-emerald-300/80"
                              : "text-rose-300/80")
                        }
                      >
                        {delta === null
                          ? currentValue > 0
                            ? "New · no previous baseline"
                            : "No previous activity"
                          : (delta > 0 ? "+" : "") +
                            delta.toFixed(1) +
                            "% vs previous"}
                        <span className="ml-1 text-white/30">
                          ({formatNumber(previousValue)})
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-white/40">
                Comparison data is unavailable or incomplete for this period.
                Choose a shorter date range to compare against retained events.
              </p>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5">
              <div className="flex items-center gap-2 text-xs text-white/45">
                <UserRoundSearch size={14} /> New visitors
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-white">
                {formatNumber(data.newReturning.newVisitors)}
              </p>
              <p className="mt-1 text-[10px] text-white/35">
                First seen in this selected range
              </p>
            </div>

            <div className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5">
              <div className="flex items-center gap-2 text-xs text-white/45">
                <Users size={14} /> Returning visitors
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-white">
                {formatNumber(data.newReturning.returningVisitors)}
              </p>
              <p className="mt-1 text-[10px] text-white/35">
                Seen before this range within retained history
              </p>
            </div>

            <div className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5">
              <div className="flex items-center gap-2 text-xs text-white/45">
                <Route size={14} /> Avg. observed session span
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-white">
                {formatDuration(
                  data.sessionMetrics.averageObservedDurationSeconds
                )}
              </p>
              <p className="mt-1 text-[10px] text-white/35">
                First-to-last recorded event, not active time
              </p>
            </div>

            <div className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5">
              <div className="flex items-center gap-2 text-xs text-white/45">
                <ArrowUpRight size={14} /> Multi-page sessions
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-white">
                {formatNumber(
                  data.sessionMetrics.sessionsWithMultiplePageViews
                )}
              </p>
              <p className="mt-1 text-[10px] text-white/35">
                Sessions with more than one recorded page view
              </p>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-white">Traffic over time</h2>
                  <p className="mt-1 text-xs text-white/35">
                    Daily page views · India time
                  </p>
                </div>
                <span className="text-[10px] text-white/35">
                  {data.daily.length} days
                </span>
              </div>

              {data.daily.length ? (
                <div className="flex h-48 items-end gap-1.5 overflow-x-auto pb-6">
                  {data.daily.map((day) => (
                    <div
                      key={day.date}
                      className="group relative flex h-full min-w-[12px] flex-1 flex-col justify-end"
                    >
                      <div
                        title={
                          day.date +
                          ": " +
                          day.pageViews +
                          " views · " +
                          day.visitors +
                          " visitors"
                        }
                        className="w-full rounded-t-sm bg-[#FFC400]/75 transition group-hover:bg-[#FFE18A]"
                        style={{
                          height:
                            Math.max(
                              3,
                              ((Number(day.pageViews) || 0) / maxViews) * 100
                            ) + "%",
                        }}
                      />
                      <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] text-white/25">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-12 text-center text-xs text-white/35">
                  No page-view data in this period.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <Globe2 size={16} className="text-[#FFC400]" />
                <h2 className="font-bold text-white">Acquisition sources</h2>
              </div>

              {data.topSources.length ? (
                <div className="space-y-4">
                  {data.topSources.map((source) => (
                    <div
                      key={source.source + source.medium}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-white/75">
                          {source.source}
                        </span>
                        <span className="mt-1 block text-[10px] text-white/35">
                          {source.medium}
                        </span>
                      </span>
                      <span className="shrink-0 text-right font-bold tabular-nums text-white">
                        {formatNumber(source.visitors)}
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(source.sessions)} sessions
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-white/35">
                  No acquisition data recorded in this period.
                </p>
              )}
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <ArrowDownRight size={16} className="text-[#FFC400]" />
                <h2 className="font-bold text-white">Conversion journey</h2>
              </div>

              <div className="space-y-4">
                {data.funnel.map((step, index) => (
                  <div
                    key={step.eventName}
                    className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-lg bg-[#FFC400]/10 text-[10px] font-bold text-[#FFE18A]">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-white/75">
                        {step.step}
                      </span>
                      <span className="mt-1 block text-[10px] text-white/35">
                        {formatNumber(step.visitors)} distinct visitors
                      </span>
                    </span>
                    <span className="text-sm font-bold tabular-nums text-white">
                      {formatNumber(step.count)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-[10px] leading-5 text-white/30">
                These are separate recorded event totals, not a strict
                user-by-user funnel. A click is not assumed to have caused an
                enquiry.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="mb-5 font-bold text-white">Top pages</h2>
              {data.topPages.length ? (
                <div className="space-y-4">
                  {data.topPages.map((page, index) => (
                    <div
                      key={page.pagePath}
                      className="grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="text-white/30">{index + 1}</span>
                      <span className="truncate text-white/70">
                        {page.pagePath}
                      </span>
                      <span className="text-right font-semibold tabular-nums text-white">
                        {formatNumber(page.views)}
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(page.visitors)} visitors
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-white/35">
                  No page views recorded yet.
                </p>
              )}
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="font-bold text-white">Scroll depth</h2>
              <p className="mt-1 text-xs text-white/35">
                Visitors reaching each recorded page milestone
              </p>

              {data.scrollDepth.length ? (
                <div className="mt-5 space-y-4">
                  {data.scrollDepth.map((item) => (
                    <div
                      key={item.percentScrolled}
                      className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="font-bold tabular-nums text-[#FFE18A]">
                        {item.percentScrolled}%
                      </span>
                      <div className="h-2 overflow-hidden rounded-full bg-white/[.07]">
                        <div
                          className="h-full rounded-full bg-[#FFC400]/75"
                          style={{
                            width:
                              Math.min(
                                100,
                                ((Number(item.visitors) || 0) /
                                  Math.max(1, Number(data.totals.visitors) || 0)) *
                                  100
                              ) + "%",
                          }}
                        />
                      </div>
                      <span className="text-right font-semibold tabular-nums text-white">
                        {formatNumber(item.visitors)}
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(item.events)} events
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-white/35">
                  No scroll milestones recorded yet.
                </p>
              )}

              <p className="mt-5 text-[10px] leading-5 text-white/30">
                A visitor may generate multiple milestone events on different
                pages. Counts show distinct visitors per milestone, not a
                single-page completion rate.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="font-bold text-white">
                Service, project &amp; blog interest
              </h2>
              <p className="mt-1 text-xs text-white/35">
                Detail-page views by recorded content slug
              </p>

              {data.contentViews.length ? (
                <div className="mt-5 space-y-3">
                  {data.contentViews.map((item) => (
                    <div
                      key={item.type + item.slug}
                      className="grid grid-cols-[54px_minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="rounded-md bg-white/[.05] px-2 py-1 text-center text-[9px] uppercase text-white/50">
                        {item.type}
                      </span>
                      <span className="truncate text-white/70">
                        {item.slug}
                      </span>
                      <span className="text-right font-semibold tabular-nums text-white">
                        {formatNumber(item.views)}
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(item.visitors)} visitors
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-white/35">
                  No service, project or blog detail views recorded yet.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
            <h2 className="mb-5 font-bold text-white">Event breakdown</h2>

            {data.events.length ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {data.events.map((event) => (
                  <div
                    key={event.eventName}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[.06] bg-white/[.02] px-4 py-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs capitalize text-white/65">
                        {event.eventName.replaceAll("_", " ")}
                      </span>
                      <span className="mt-1 block text-[10px] text-white/30">
                        {formatNumber(event.visitors)} visitors
                      </span>
                    </span>
                    <span className="font-bold tabular-nums text-[#FFE18A]">
                      {formatNumber(event.count)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/35">No events recorded yet.</p>
            )}
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="font-bold text-white">Landing pages</h2>
              <p className="mt-1 text-xs text-white/35">
                First recorded page view in each session
              </p>

              {data.landingPages.length ? (
                <div className="mt-5 space-y-4">
                  {data.landingPages.map((page) => (
                    <div
                      key={page.pagePath}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="truncate text-white/70">
                        {page.pagePath}
                      </span>
                      <span className="text-right font-semibold tabular-nums text-white">
                        {formatNumber(page.sessions)} sessions
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(page.visitors)} visitors
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-white/35">
                  No session landing pages recorded yet.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="font-bold text-white">Exit pages</h2>
              <p className="mt-1 text-xs text-white/35">
                Last recorded page view in each session
              </p>

              {data.exitPages.length ? (
                <div className="mt-5 space-y-4">
                  {data.exitPages.map((page) => (
                    <div
                      key={page.pagePath}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="truncate text-white/70">
                        {page.pagePath}
                      </span>
                      <span className="text-right font-semibold tabular-nums text-white">
                        {formatNumber(page.sessions)} sessions
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(page.visitors)} visitors
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-white/35">
                  No session exit pages recorded yet.
                </p>
              )}
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="font-bold text-white">Page activity time</h2>
              <p className="mt-1 text-xs text-white/35">
                Approximate active-tab time from recorded engagement events
              </p>

              {data.pageEngagement.length ? (
                <div className="mt-5 space-y-4">
                  {data.pageEngagement.map((page) => (
                    <div
                      key={page.pagePath}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-white/70">
                          {page.pagePath}
                        </span>
                        <span className="mt-1 block text-[10px] text-white/35">
                          {formatNumber(page.visitors)} visitors ·{" "}
                          {formatNumber(page.eventCount)} recordings ·{" "}
                          {formatNumber(page.averageSecondsPerRecordedVisit)}s
                          average per recording
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums text-[#FFE18A]">
                        {formatDuration(page.activeSeconds)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-white/35">
                  No page activity-time events recorded in this period yet.
                </p>
              )}

              <p className="mt-5 text-[10px] leading-5 text-white/30">
                Visible-tab time is an estimate based on page visibility and
                recent interaction. It is not a precise measure of attention.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="font-bold text-white">
                Enquiry attribution by page
              </h2>
              <p className="mt-1 text-xs text-white/35">
                Page where the successful enquiry event was recorded
              </p>

              {data.conversionPages.length ? (
                <div className="mt-5 space-y-4">
                  {data.conversionPages.map((page) => (
                    <div
                      key={page.pagePath}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-xs"
                    >
                      <span className="truncate text-white/70">
                        {page.pagePath}
                      </span>
                      <span className="text-right font-semibold tabular-nums text-white">
                        {formatNumber(page.enquiries)}
                        <span className="block text-[9px] font-normal text-white/30">
                          {formatNumber(page.visitors)} visitors
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-white/35">
                  No successful enquiry events recorded in this period.
                </p>
              )}
            </div>
          </section>
        </>
      ) : !error ? (
        <p className="text-sm text-white/40">No analytics data available.</p>
      ) : null}
    </main>
  );
}

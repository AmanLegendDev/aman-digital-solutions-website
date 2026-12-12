"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, Eye, MousePointerClick, Users, RefreshCw, CalendarDays, Globe2, Download, UserRoundSearch } from "lucide-react";

type AnalyticsData = {
  success: boolean;
  range: { from: string; to: string };
  totals: { pageViews: number; visitors: number; sessions: number; enquiries: number };
  daily: { date: string; pageViews: number; visitors: number }[];
  topPages: { pagePath: string; views: number; visitors: number }[];
  events: { eventName: string; count: number }[];
  topSources: { source: string; visitors: number }[];
};

function dateValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

function MetricCard({ label, value, detail, icon: Icon }: {
  label: string; value: number; detail: string; icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-[#FFC400]/15 bg-[#11161C] p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-white/55">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[0.08] text-[#FFC400]"><Icon size={17} /></span>
      </div>
      <p className="mt-4 text-3xl font-black tabular-nums text-white">{value.toLocaleString("en-IN")}</p>
      <p className="mt-1 text-[11px] text-white/35">{detail}</p>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const today = useMemo(() => new Date(), []);
  const [from, setFrom] = useState(dateValue(new Date(today.getTime() - 29 * 86400000)));
  const [to, setTo] = useState(dateValue(today));
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({
        from: new Date(from + "T00:00:00.000Z").toISOString(),
        to: new Date(to + "T23:59:59.999Z").toISOString(),
      });
      const response = await fetch("/api/admin/analytics?" + query.toString(), {
        cache: "no-store",
        credentials: "same-origin",
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Unable to load analytics.");
      }
      setData(result as AnalyticsData);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load analytics.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { void load(); }, [load]);

  const maxViews = Math.max(1, ...(data?.daily.map((day) => day.pageViews) ?? [1]));

  return (
    <main className="space-y-7">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">Aman Digital Solutions / Insights</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Visitor analytics</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/45">First-party website activity from visitors who explicitly enabled analytics cookies.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[10px] text-white/45">From<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border border-white/10 bg-[#11161C] px-3 py-2 text-xs text-white" /></label>
          <label className="text-[10px] text-white/45">To<input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border border-white/10 bg-[#11161C] px-3 py-2 text-xs text-white" /></label>
          <Link href="/admin/analytics/visitors" className="inline-flex h-[37px] items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-semibold text-white/75 transition hover:border-[#FFC400]/35 hover:text-[#FFE18A]"><UserRoundSearch size={13} /> Visitors</Link>\n          <a href={"/api/admin/analytics/export?" + new URLSearchParams({ from: new Date(from + "T00:00:00.000Z").toISOString(), to: new Date(to + "T23:59:59.999Z").toISOString() }).toString()} className="inline-flex h-[37px] items-center gap-2 rounded-lg border border-[#FFC400]/30 bg-[#FFC400]/10 px-3 text-xs font-semibold text-[#FFE18A] transition hover:bg-[#FFC400]/15"><Download size={13} /> Export full report</a>\n          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-[37px] items-center gap-2 rounded-lg border border-[#FFC400]/25 bg-[#FFC400]/10 px-3 text-xs font-semibold text-[#FFE18A] transition hover:bg-[#FFC400]/15 disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh</button>
        </div>
      </header>

      <div className="flex items-start gap-3 rounded-xl border border-sky-400/15 bg-sky-400/[0.05] p-4 text-xs leading-5 text-sky-100/70">
        <CalendarDays size={16} className="mt-0.5 shrink-0 text-sky-300" />
        <p>Analytics is consent-based. Visitors who decline or have not selected analytics cookies are not included. Event records are automatically retained for 180 days; no raw IP address, full user-agent, form contents or contact details are stored.</p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-sm text-red-200">{error}</div>}

      {loading && !data ? (
        <div className="rounded-2xl border border-white/10 bg-[#11161C] p-10 text-center text-sm text-white/45">Loading analytics…</div>
      ) : data ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Unique visitors" value={data.totals.visitors} detail="Consented visitor IDs" icon={Users} />
            <MetricCard label="Page views" value={data.totals.pageViews} detail="Recorded page_view events" icon={Eye} />
            <MetricCard label="Sessions" value={data.totals.sessions} detail="30-minute inactivity sessions" icon={Activity} />
            <MetricCard label="Enquiry conversions" value={data.totals.enquiries} detail="Successful enquiry events received" icon={MousePointerClick} />
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <div className="mb-6 flex items-center justify-between"><div><h2 className="font-bold text-white">Traffic over time</h2><p className="mt-1 text-xs text-white/35">Daily page views</p></div><span className="text-[10px] text-white/35">{data.daily.length} days</span></div>
              {data.daily.length ? <div className="flex h-48 items-end gap-1.5 overflow-x-auto pb-6">
                {data.daily.map((day) => <div key={day.date} className="group relative flex h-full min-w-[12px] flex-1 flex-col justify-end">
                  <div title={day.date + ": " + day.pageViews + " views"} className="w-full rounded-t-sm bg-[#FFC400]/75 transition group-hover:bg-[#FFE18A]" style={{ height: Math.max(3, (day.pageViews / maxViews) * 100) + "%" }} />
                  <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] text-white/25">{day.date.slice(5)}</span>
                </div>)}
              </div> : <p className="py-12 text-center text-xs text-white/35">No page-view data in this period.</p>}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-2"><Globe2 size={16} className="text-[#FFC400]" /><h2 className="font-bold text-white">Top traffic sources</h2></div>
              {data.topSources.length ? <div className="space-y-4">{data.topSources.map((source) => <div key={source.source} className="flex items-center justify-between gap-3 text-xs"><span className="truncate text-white/65">{source.source}</span><span className="font-bold tabular-nums text-white">{source.visitors.toLocaleString("en-IN")}</span></div>)}</div> : <p className="text-xs text-white/35">No UTM-tagged traffic recorded.</p>}
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="mb-5 font-bold text-white">Top pages</h2>
              {data.topPages.length ? <div className="space-y-4">{data.topPages.map((page, index) => <div key={page.pagePath} className="grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 text-xs"><span className="text-white/30">{index + 1}</span><span className="truncate text-white/70">{page.pagePath}</span><span className="text-right font-semibold tabular-nums text-white">{page.views.toLocaleString("en-IN")} <span className="block text-[9px] font-normal text-white/30">{page.visitors} visitors</span></span></div>)}</div> : <p className="text-xs text-white/35">No page views recorded yet.</p>}
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#11161C] p-5 sm:p-6">
              <h2 className="mb-5 font-bold text-white">Events</h2>
              {data.events.length ? <div className="space-y-3">{data.events.map((event) => <div key={event.eventName} className="flex items-center justify-between gap-3 border-b border-white/[0.05] pb-3 text-xs last:border-0"><span className="truncate text-white/65">{event.eventName.replaceAll("_", " ")}</span><span className="font-bold tabular-nums text-[#FFE18A]">{event.count.toLocaleString("en-IN")}</span></div>)}</div> : <p className="text-xs text-white/35">No events recorded yet.</p>}
            </div>
          </section>
        </>
      ) : !error ? <p className="text-sm text-white/40">No analytics data available.</p> : null}
    </main>
  );
}

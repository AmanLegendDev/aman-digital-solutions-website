"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, CheckCircle2, Download, ExternalLink, Eye, MousePointerClick,
  RefreshCw, Search, ShieldCheck, Target, Unplug,
} from "lucide-react";
import { buildSearchConsoleCsv } from "@/lib/google-search-console/export-csv";

type MetricRow = { dimension: string; clicks: number; impressions: number; ctr: number; position: number };
type Report = {
  success: boolean;
  property: string;
  filters: { country: string; device: string };
  range: { startDate: string; endDate: string; previousStart: string; previousEnd: string; comparisonAvailable?: boolean };
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  comparison: null | { previousTotals: { clicks: number; impressions: number; ctr: number; position: number }; clicksChangePercent: number | null; impressionsChangePercent: number | null; ctrChangePoints: number | null; positionChange: number };
  daily: Array<{ date: string; clicks: number; impressions: number; ctr: number; position: number }>;
  queries: MetricRow[];
  pages: MetricRow[];
  countries: MetricRow[];
  devices: MetricRow[];
  searchAppearance: MetricRow[];
  insights: { keywordOpportunities: MetricRow[]; pageOpportunities: MetricRow[]; decliningPages: Array<MetricRow & { previousClicks: number; changePercent: number }>; cannibalizationCandidates: Array<{ query: string; page: string; clicks: number; impressions: number; ctr: number; position: number }> };
  rowCoverage: { queries: { returned: number; mayBeTruncated: boolean }; pages: { returned: number; mayBeTruncated: boolean }; queryPagePairs: { returned: number; mayBeTruncated: boolean; loaded?: boolean } };
  filterOptions: { countries: string[]; devices: string[] };
  unavailable?: string[];
  limitations: { rowLimit: number; dataState: string; note: string };
};

function dateValue(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
function formatNumber(value: number) { return Math.round(value).toLocaleString("en-IN"); }
function formatPercent(value: number) { return (value * 100).toFixed(2) + "%"; }
function formatPosition(value: number) { return value ? value.toFixed(1) : "—"; }
function countryLabel(code: string) {
  const names: Record<string, string> = { ARE: "United Arab Emirates", USA: "United States", GBR: "United Kingdom", IND: "India" };
  return names[code.toUpperCase()] ?? code.toUpperCase();
}
function downloadCsv(report: Report) {
  const csv = buildSearchConsoleCsv(report, report.filters);
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download =
    "ads-search-console-" +
    report.range.startDate +
    "-to-" +
    report.range.endDate +
    ".csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: React.ElementType }) {
  return <div className="rounded-2xl border border-[#FFC400]/15 bg-[#11161C] p-5">
    <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-white/55">{label}</p><span className="grid h-9 w-9 place-items-center rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[0.08] text-[#FFC400]"><Icon size={17} /></span></div>
    <p className="mt-4 text-3xl font-black tabular-nums text-white">{value}</p><p className="mt-1 text-[11px] text-white/35">{detail}</p>
  </div>;
}
function DataTable({ title, subtitle, rows, unavailable = false, kind = "standard" }: { title: string; subtitle: string; rows: MetricRow[]; unavailable?: boolean; kind?: "standard" | "opportunity" | "decline" }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const filtered = useMemo(() => rows.filter((row) => row.dimension.toLowerCase().includes(search.trim().toLowerCase())), [rows, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleRows = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  return <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#11161C]">
    <div className="border-b border-white/[.07] px-5 py-4"><h2 className="font-bold text-white">{title}</h2><p className="mt-1 text-[11px] text-white/35">{subtitle}</p></div>
    {unavailable ? <p className="px-5 py-8 text-center text-xs text-amber-300">Section unavailable for this report. Missing data is not zero traffic.</p> : rows.length ? <><div className="flex items-center justify-between gap-2 border-b border-white/[.05] px-5 py-3"><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Filter rows…" aria-label={"Filter " + title} className="w-full max-w-xs rounded-lg border border-white/10 bg-[#090D12] px-3 py-2 text-xs text-white" /><span className="text-[10px] text-white/35">{filtered.length} rows</span></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs">
      <thead className="bg-white/[.025] text-[10px] uppercase tracking-wider text-white/35"><tr><th className="px-5 py-3 font-semibold">Dimension</th><th className="px-3 py-3 text-right font-semibold">Clicks</th><th className="px-3 py-3 text-right font-semibold">Impressions</th><th className="px-3 py-3 text-right font-semibold">CTR</th><th className="px-5 py-3 text-right font-semibold">Position</th>{kind === "decline" && <th className="px-5 py-3 text-right font-semibold">Change</th>}</tr></thead>
      <tbody>{visibleRows.map((row, index) => <tr key={row.dimension} className="border-t border-white/[.05] hover:bg-white/[.02]"><td className="max-w-[360px] truncate px-5 py-3 text-white/75" title={row.dimension}><span className="mr-2 text-[10px] text-white/25">{currentPage * pageSize + index + 1}.</span>{row.dimension}</td><td className="px-3 py-3 text-right tabular-nums text-white/70">{formatNumber(row.clicks)}</td><td className="px-3 py-3 text-right tabular-nums text-white/70">{formatNumber(row.impressions)}</td><td className="px-3 py-3 text-right tabular-nums text-white/70">{formatPercent(row.ctr)}</td><td className="px-5 py-3 text-right tabular-nums text-white/70">{formatPosition(row.position)}</td>{kind === "decline" && <td className="px-5 py-3 text-right font-semibold tabular-nums text-red-300">{Number((row as MetricRow & { changePercent?: number }).changePercent ?? 0).toFixed(1)}%</td>}</tr>)}</tbody>
    </table></div><div className="flex items-center justify-between border-t border-white/[.05] px-5 py-3 text-[10px] text-white/35"><span>Page {currentPage + 1} of {pageCount}</span><div className="flex gap-2"><button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="rounded-md border border-white/10 px-3 py-1.5 disabled:opacity-30">Previous</button><button disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)} className="rounded-md border border-white/10 px-3 py-1.5 disabled:opacity-30">Next</button></div></div></> : <p className="px-5 py-8 text-center text-xs text-white/35">No rows returned for this date range.</p>}
  </section>;
}

export default function SearchConsolePage() {
  const today = useMemo(() => new Date(), []);
  const latest = useMemo(() => new Date(today.getTime() - 3 * 86400000), [today]);
  const [startDate, setStartDate] = useState(dateValue(new Date(latest.getTime() - 27 * 86400000)));
  const [endDate, setEndDate] = useState(dateValue(latest));
  const [connected, setConnected] = useState(false);
  const [connectedAt, setConnectedAt] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [pairsLoading, setPairsLoading] = useState(false);
  const [pairsError, setPairsError] = useState("");
  const reportRequest = useRef(0);
  async function loadPairs() {
    if (!report || report.rowCoverage.queryPagePairs.loaded) return;
    const version = reportRequest.current;
    const selected = report;
    setPairsLoading(true);
    setPairsError("");
    try {
      const params = new URLSearchParams({
        startDate: selected.range.startDate, endDate: selected.range.endDate, pairsOnly: "1",
      });
      if (selected.filters.country) params.set("country", selected.filters.country);
      if (selected.filters.device) params.set("device", selected.filters.device);
      const response = await fetch("/api/admin/search-console/report?" + params, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Unable to load query/page pairs.");
      if (version === reportRequest.current) setReport(current => current ? {
        ...current,
        insights: { ...current.insights, cannibalizationCandidates: data.candidates },
        rowCoverage: { ...current.rowCoverage, queryPagePairs: { ...data.coverage, loaded: true } },
      } : current);
    } catch (error) {
      if (version === reportRequest.current) setPairsError(error instanceof Error ? error.message : "Unable to load query/page pairs.");
    } finally { if (version === reportRequest.current) setPairsLoading(false); }
  }
  const [statusLoading, setStatusLoading] = useState(true);
  const [error, setError] = useState("");
  const [country, setCountry] = useState("");
  const [device, setDevice] = useState("");

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const response = await fetch("/api/admin/search-console/status", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to check connection.");
      setConnected(Boolean(data.connected));
      setConnectedAt(data.connectedAt ? new Date(data.connectedAt).toLocaleString("en-IN") : null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to check connection.");
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadReport = useCallback(async () => {
    if (!connected) return;
    const version = ++reportRequest.current;
    setPairsError("");
    setPairsLoading(false);
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ startDate, endDate });
      if (country) params.set("country", country);
      if (device) params.set("device", device);
      const response = await fetch("/api/admin/search-console/report?" + params.toString(), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || "Unable to load Search Console data.");
      if (version === reportRequest.current) setReport(data as Report);
    } catch (caught) {
      if (version === reportRequest.current) {
        setError(caught instanceof Error ? caught.message : "Unable to load Search Console data.");
        setReport(null);
      }
    } finally {
      if (version === reportRequest.current) setLoading(false);
    }
  }, [connected, startDate, endDate, country, device]);

  useEffect(() => { void loadStatus(); }, [loadStatus]);
  useEffect(() => { if (connected) void loadReport(); }, [connected, loadReport]);

  const unavailable = (...names: string[]) => names.some((name) => report?.unavailable?.includes(name));
  const countryOptions = [...new Set([country, ...(report?.filterOptions.countries ?? [])].filter(Boolean))];
  const maxImpressions = Math.max(1, ...(report?.daily.map((row) => row.impressions) ?? [1]));
  const maxClicks = Math.max(1, ...(report?.daily.map((row) => row.clicks) ?? [1]));
  const disconnect = async () => {
    if (!window.confirm("Disconnect Google Search Console from this admin dashboard?")) return;
    const response = await fetch("/api/admin/search-console/disconnect", { method: "DELETE" });
    if (!response.ok) { setError("Unable to disconnect Search Console."); return; }
    reportRequest.current++;
    setConnected(false); setReport(null); setConnectedAt(null); setLoading(false); setPairsLoading(false);
  };

  return <main className="space-y-7">
    <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">Aman Digital Solutions / Organic search</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Google Search Console</h1><p className="mt-2 max-w-2xl text-sm text-white/45">Search performance, query opportunities and page-level SEO signals for your verified domain.</p></div>
      <div className="flex flex-wrap gap-2">
        {report && <button disabled={loading || pairsLoading} onClick={() => downloadCsv(report)} className="inline-flex items-center gap-2 rounded-xl border border-[#FFC400]/30 bg-[#FFC400]/10 px-4 py-2.5 text-xs font-semibold text-[#FFE18A] hover:bg-[#FFC400]/15 disabled:opacity-50"><Download size={14} /> Export report CSV</button>}
        {connected && <button onClick={disconnect} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/55 hover:border-red-400/30 hover:text-red-300"><Unplug size={14} /> Disconnect</button>}
        {connected && <button onClick={() => void loadReport()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/70 hover:border-[#FFC400]/30 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh</button>}
      </div>
    </header>

    {error && <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.06] p-4 text-sm text-red-200">{error}</div>}

    {statusLoading ? <div className="rounded-2xl border border-white/10 bg-[#11161C] p-10 text-center text-sm text-white/45">Checking Google connection…</div> : !connected ? <section className="rounded-2xl border border-[#FFC400]/20 bg-gradient-to-br from-[#29230F] via-[#191D21] to-[#11151A] p-6 sm:p-9">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between"><div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-[#FFC400]/20 bg-[#FFC400]/10 px-3 py-1.5 text-[10px] font-semibold text-[#FFE18A]"><ShieldCheck size={13} /> Read-only Google access</span><h2 className="mt-4 text-2xl font-bold text-white">Connect your Search Console property</h2><p className="mt-2 text-sm leading-6 text-white/55">Authorize the Google account that has access to <strong className="text-white">sc-domain:amandigitalsolutions.com</strong>. ADS stores an encrypted refresh token and requests Search Console data only; it cannot change your property settings.</p><p className="mt-3 text-xs text-white/35">Required scope: webmasters.readonly</p></div><a href="/api/google-search-console/connect" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-5 py-3 text-sm font-bold text-[#17130A] transition hover:bg-[#FFE18A]">Connect Google account <ExternalLink size={15} /></a></div>
    </section> : <>
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-400/15 bg-emerald-400/[.04] p-4 sm:flex-row sm:items-center"><div className="flex items-start gap-3"><CheckCircle2 size={18} className="mt-0.5 text-emerald-300" /><div><p className="text-sm font-semibold text-emerald-100">Search Console connected</p><p className="mt-1 text-[11px] text-emerald-100/45">{report?.property ?? "sc-domain:amandigitalsolutions.com"}{connectedAt ? " · Connected " + connectedAt : ""}</p></div></div><span className="text-[10px] text-emerald-100/45">Read-only access</span></section>

      <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/[.08] bg-[#11161C] p-4">
        <label className="text-[10px] text-white/45">Start date<input type="date" value={startDate} max={endDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1 block rounded-lg border border-white/10 bg-[#090D12] px-3 py-2 text-xs text-white" /></label>
        <label className="text-[10px] text-white/45">End date<input type="date" value={endDate} min={startDate} max={dateValue(latest)} onChange={(event) => setEndDate(event.target.value)} className="mt-1 block rounded-lg border border-white/10 bg-[#090D12] px-3 py-2 text-xs text-white" /></label>
        <label className="text-[10px] text-white/45">Country<select value={country} onChange={(event) => setCountry(event.target.value)} className="mt-1 block min-w-32 rounded-lg border border-white/10 bg-[#090D12] px-3 py-2 text-xs text-white"><option value="">All countries</option>{countryOptions.map((code) => <option key={code} value={code}>{countryLabel(code)}</option>)}</select></label>
        <label className="text-[10px] text-white/45">Device<select value={device} onChange={(event) => setDevice(event.target.value)} className="mt-1 block min-w-32 rounded-lg border border-white/10 bg-[#090D12] px-3 py-2 text-xs text-white"><option value="">All devices</option><option value="DESKTOP">Desktop</option><option value="MOBILE">Mobile</option><option value="TABLET">Tablet</option>{(report?.filterOptions.devices ?? []).filter((value) => !["DESKTOP", "MOBILE", "TABLET"].includes(value)).map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <button onClick={() => void loadReport()} disabled={loading} className="inline-flex h-[37px] items-center gap-2 rounded-lg bg-[#FFC400] px-4 text-xs font-bold text-[#17130A] disabled:opacity-50"><Search size={13} /> Apply filters</button>
        <p className="ml-auto max-w-sm text-[10px] leading-4 text-white/30">Final data only. Search Console reporting commonly lags by a few days; the end date is capped at three days ago.</p>
      </section>

      {Boolean(report?.unavailable?.length) && <p role="status" className="text-xs text-amber-300">Unavailable sections: {report?.unavailable?.join(", ")}. These are missing data, not measured zeroes.</p>}
      {loading && !report ? <div className="rounded-2xl border border-white/10 bg-[#11161C] p-10 text-center text-sm text-white/45">Loading Search Console report…</div> : report ? <>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total clicks" value={formatNumber(report.totals.clicks)} detail="Organic Google search clicks" icon={MousePointerClick} />
          <MetricCard label="Impressions" value={formatNumber(report.totals.impressions)} detail="Search result appearances" icon={Eye} />
          <MetricCard label="Average CTR" value={formatPercent(report.totals.ctr)} detail="Clicks divided by impressions" icon={Activity} />
          <MetricCard label="Average position" value={formatPosition(report.totals.position)} detail="Lower position number is better" icon={Target} />
        </section>

        <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5"><h2 className="font-bold text-white">Period-over-period comparison</h2><p className="mt-1 text-[11px] text-white/35">Current range vs equal-length previous period ({report.range.previousStart} to {report.range.previousEnd}).</p>{report.comparison ? <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Clicks",value:report.comparison.clicksChangePercent,unit:"%"},{label:"Impressions",value:report.comparison.impressionsChangePercent,unit:"%"},{label:"CTR",value:report.comparison.ctrChangePoints,unit:" pp"},{label:"Position",value:report.comparison.positionChange,unit:""}].map((item)=><div key={item.label} className="rounded-xl border border-white/[.06] p-4"><p className="text-[10px] text-white/40">{item.label}</p><p className="mt-2 text-xl font-bold text-white">{item.value===null?"No baseline":(item.value>0?"+":"")+item.value.toFixed(1)+item.unit}</p></div>)}</div>:<p className="mt-3 text-xs text-white/40">Previous-period comparison is unavailable for this date range.</p>}</section>

        <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold text-white">Daily search performance</h2><p className="mt-1 text-xs text-white/35">Daily clicks and impressions, shown on separate scales</p></div><span className="text-[10px] text-white/35">{report.daily.length} days</span></div>
          {unavailable("Daily performance") ? <p className="mt-5 text-xs text-amber-300">Daily performance unavailable. Refresh to retry.</p> : report.daily.length ? <div className="mt-6 space-y-3">{report.daily.map((row) => <div key={row.date} className="grid grid-cols-[54px_minmax(0,1fr)_112px] items-center gap-3 text-[10px]"><span className="tabular-nums text-white/40">{row.date.slice(5)}</span><div className="space-y-1"><div className="h-2 overflow-hidden rounded-full bg-white/[.05]"><div className="h-full rounded-full bg-[#FFC400]" style={{ width: Math.max(row.impressions ? 1 : 0, row.impressions / maxImpressions * 100) + "%" }} /></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[.05]"><div className="h-full rounded-full bg-sky-400" style={{ width: Math.max(row.clicks ? 1 : 0, row.clicks / maxClicks * 100) + "%" }} /></div></div><span className="text-right tabular-nums text-white/60">{formatNumber(row.clicks)} clicks<br />{formatNumber(row.impressions)} imp.</span></div>)}</div> : <p className="mt-5 text-xs text-white/35">No daily data available.</p>}
          <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-white/40"><span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#FFC400]" /> Impressions</span><span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-sky-400" /> Clicks</span></div>
        </section>

        <section className="grid gap-5 xl:grid-cols-2">
          <DataTable title="Search queries" unavailable={unavailable("Queries")} subtitle="Actual queries returned by Search Console, sorted by clicks" rows={[...report.queries].sort((a,b) => b.clicks-a.clicks)} />
          <DataTable title="Top pages" unavailable={unavailable("Pages")} subtitle="Landing pages receiving organic search visibility" rows={[...report.pages].sort((a,b) => b.clicks-a.clicks)} />
          <DataTable title="Countries" unavailable={unavailable("Countries")} subtitle="Search performance by visitor country" rows={[...report.countries].sort((a,b) => b.clicks-a.clicks)} />
          <DataTable title="Devices" unavailable={unavailable("Devices")} subtitle="Desktop, mobile and tablet performance" rows={report.devices} />
          <DataTable title="Search appearance" unavailable={unavailable("Search appearance")} subtitle="Enhanced search result appearance types, when available" rows={report.searchAppearance} />
        </section>

        <section className="space-y-4">
          <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#FFC400]">SEO action centre</p><h2 className="mt-1 text-xl font-bold text-white">Opportunities worth investigating</h2><p className="mt-1 text-xs text-white/35">Heuristics based on this report, not guaranteed ranking predictions.</p></div>
          <div className="grid gap-5 xl:grid-cols-2">
            <DataTable title="Keyword opportunities" unavailable={unavailable("Queries")} subtitle="20+ impressions, average position 4–20 and CTR below 3%. Improve title/meta relevance and match search intent." rows={report.insights.keywordOpportunities} kind="opportunity" />
            <DataTable title="Page CTR opportunities" unavailable={unavailable("Pages")} subtitle="30+ impressions, position 5–25 and CTR below 2.5%. Review title tags, descriptions and snippet clarity." rows={report.insights.pageOpportunities} kind="opportunity" />
            <DataTable title="Declining pages" unavailable={unavailable("Pages", "Previous pages")} subtitle="Pages observed in both periods with at least 30% fewer clicks. Omitted pages are not assumed to have zero traffic." rows={report.insights.decliningPages} kind="decline" />
            <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#11161C] xl:col-span-2"><div className="border-b border-white/[.07] px-5 py-4"><h2 className="font-bold text-white">Possible keyword cannibalisation</h2><p className="mt-1 text-[11px] text-white/35">One query receiving impressions on multiple URLs. This is a review signal, not proof of cannibalisation.</p></div>{!report.rowCoverage.queryPagePairs.loaded ? <div className="px-5 py-5"><button onClick={() => void loadPairs()} disabled={pairsLoading || loading} className="rounded-lg border border-[#FFC400]/30 px-3 py-2 text-xs font-semibold text-[#FFC400] disabled:opacity-50">{pairsLoading ? "Loading query/page pairs…" : "Load detailed query/page analysis"}</button>{pairsError && <p role="alert" className="mt-2 text-xs text-red-300">{pairsError}</p>}</div> : report.insights.cannibalizationCandidates.length ? <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="text-[10px] uppercase text-white/35"><tr><th className="px-5 py-3">Query</th><th className="px-5 py-3">Page</th><th className="px-3 py-3 text-right">Clicks</th><th className="px-5 py-3 text-right">Impressions</th></tr></thead><tbody>{report.insights.cannibalizationCandidates.map((row,index)=><tr key={row.query+row.page+index} className="border-t border-white/[.05]"><td className="max-w-[220px] px-5 py-3 text-white/75">{row.query}</td><td className="max-w-[360px] truncate px-5 py-3 text-white/55" title={row.page}>{row.page}</td><td className="px-3 py-3 text-right text-white/65">{formatNumber(row.clicks)}</td><td className="px-5 py-3 text-right text-white/65">{formatNumber(row.impressions)}</td></tr>)}</tbody></table></div> : <p className="px-5 py-7 text-xs text-white/35">No multi-page query candidates in this report.</p>}</section>
          </div>
        </section>

        <section className="rounded-2xl border border-[#FFC400]/15 bg-[#11161C] p-5"><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#FFC400]">Search-led content research</p><h2 className="mt-1 text-lg font-bold text-white">Build content from real search queries</h2><p className="mt-2 max-w-3xl text-xs leading-5 text-white/45">Use the Search queries table above as the source of real impressions and clicks. Group closely related queries by intent, map each group to one relevant page, and avoid creating pages just because a third-party trend tool shows a spike.</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-white/[.06] p-3 text-xs text-white/65"><strong className="text-white">1. Find demand already visible</strong><p className="mt-1 text-[11px] leading-5 text-white/40">Filter queries with impressions but low clicks. Review whether the page answers the exact search intent.</p></div><div className="rounded-xl border border-white/[.06] p-3 text-xs text-white/65"><strong className="text-white">2. Map query to one URL</strong><p className="mt-1 text-[11px] leading-5 text-white/40">Use page-level and multi-page query signals to decide whether to improve an existing page or create a genuinely new one.</p></div><div className="rounded-xl border border-white/[.06] p-3 text-xs text-white/65"><strong className="text-white">3. Measure after publishing</strong><p className="mt-1 text-[11px] leading-5 text-white/40">Record the change date and compare clicks, impressions, CTR and position after 28–56 days.</p></div></div><p className="mt-3 text-[10px] text-white/30">No search volume, trend score or keyword demand is estimated when Search Console does not provide it.</p></section>

        <section className="rounded-2xl border border-white/[.08] bg-sky-400/[.035] p-4 text-xs leading-5 text-white/60"><p className="font-semibold text-white">API row coverage</p><div className="mt-3 grid gap-3 sm:grid-cols-3"><div><strong className="text-white">{unavailable("Queries") ? "Unavailable" : report.rowCoverage.queries.returned.toLocaleString("en-IN")}</strong><p className="text-[10px] text-white/40">Query rows returned{report.rowCoverage.queries.mayBeTruncated ? " · may be capped" : ""}</p></div><div><strong className="text-white">{unavailable("Pages") ? "Unavailable" : report.rowCoverage.pages.returned.toLocaleString("en-IN")}</strong><p className="text-[10px] text-white/40">Page rows returned{report.rowCoverage.pages.mayBeTruncated ? " · may be capped" : ""}</p></div><div><strong className="text-white">{report.rowCoverage.queryPagePairs.loaded ? report.rowCoverage.queryPagePairs.returned.toLocaleString("en-IN") : "—"}</strong><p className="text-[10px] text-white/40">Query/page pairs{!report.rowCoverage.queryPagePairs.loaded ? " · not loaded" : ""}{report.rowCoverage.queryPagePairs.mayBeTruncated ? " · may be capped" : ""}</p></div></div><p className="mt-2 text-[10px] text-white/35">{report.limitations.note}</p></section>

        <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5"><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#FFC400]">Technical SEO checks</p><h2 className="mt-1 text-lg font-bold text-white">Verification shortcuts</h2><p className="mt-1 text-xs text-white/40">These are direct inspection tools, not automated pass/fail results. Open them during a technical review and record any fixes separately.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><a href="https://www.amandigitalsolutions.com/sitemap.xml" target="_blank" rel="noreferrer" className="rounded-xl border border-white/[.07] p-3 hover:border-[#FFC400]/30"><strong className="text-xs text-white">XML sitemap ↗</strong><p className="mt-1 text-[11px] text-white/40">Check submitted URLs and sitemap response.</p></a><a href="https://www.amandigitalsolutions.com/robots.txt" target="_blank" rel="noreferrer" className="rounded-xl border border-white/[.07] p-3 hover:border-[#FFC400]/30"><strong className="text-xs text-white">Robots.txt ↗</strong><p className="mt-1 text-[11px] text-white/40">Review crawl directives and sitemap reference.</p></a><a href="https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fwww.amandigitalsolutions.com%2F" target="_blank" rel="noreferrer" className="rounded-xl border border-white/[.07] p-3 hover:border-[#FFC400]/30"><strong className="text-xs text-white">PageSpeed Insights ↗</strong><p className="mt-1 text-[11px] text-white/40">Check Core Web Vitals and page performance.</p></a><a href="https://search.google.com/test/rich-results" target="_blank" rel="noreferrer" className="rounded-xl border border-white/[.07] p-3 hover:border-[#FFC400]/30"><strong className="text-xs text-white">Rich Results Test ↗</strong><p className="mt-1 text-[11px] text-white/40">Validate eligible structured data on key URLs.</p></a></div></section>

        <section className="rounded-2xl border border-sky-400/15 bg-sky-400/[.04] p-4 text-xs leading-5 text-sky-100/65"><div className="flex items-start gap-3"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-sky-300" /><div><p className="font-semibold text-sky-100">Data coverage and interpretation</p><p className="mt-1">The Search Analytics API returns up to {report.limitations.rowLimit.toLocaleString("en-IN")} rows per dimension request. Google may omit anonymized or low-volume queries, so this is not a complete list of every search made. CTR and average position are weighted averages; do not add or average these values across rows. Position is an average, not a fixed rank.</p></div></div></section>
      </> : <div className="rounded-2xl border border-white/10 bg-[#11161C] p-10 text-center text-sm text-white/45">No report loaded. Choose a date range and refresh.</div>}
    </>}
  </main>;
}

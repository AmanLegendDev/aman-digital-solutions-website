"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, RefreshCw, Search, Users } from "lucide-react";

type Visitor = {
  visitorId: string;
  label: string | null;
  firstSeen: string;
  lastSeen: string;
  sessions: number;
  pageViews: number;
  uniquePages: number;
  enquiries: number;
  lastPage: string;
  lastEvent: string;
  source: string;
};

type DirectoryResponse = {
  visitors: Visitor[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function VisitorDirectoryPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRef(0);

  const load = useCallback(async (targetPage = 0, append = false, query = "") => {
    const version = ++requestVersion.current;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ page: String(targetPage) });
      if (query) params.set("q", query);
      const response = await fetch("/api/admin/analytics/visitors?" + params.toString(), {
        cache: "no-store",
        credentials: "same-origin",
      });
      const result = await response.json() as DirectoryResponse & { success?: boolean; error?: string };
      if (version !== requestVersion.current) return;
      if (!response.ok || !result.success) throw new Error(result.error || "Could not load visitors.");

      setVisitors((current) => append ? [...current, ...result.visitors] : result.visitors);
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (err) {
      if (version === requestVersion.current) {
        setError(err instanceof Error ? err.message : "Could not load visitors.");
      }
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void load(0, false, search.trim());
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [load, search]);

  const filteredVisitors = visitors;

  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/admin/analytics" className="mb-4 inline-flex items-center gap-2 text-xs text-white/45 hover:text-[#FFC400]">
            <ArrowLeft size={14} /> Analytics overview
          </Link>
          <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#FFC400]">Visitor intelligence</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Anonymous visitors</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/45">
            Consent-based browser IDs, admin-assigned labels and recorded website activity. No identity guessing or fingerprinting.
          </p>
        </div>
        <button onClick={() => void load(0, false, search.trim())} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-[#FFC400]/25 px-4 py-2.5 text-xs font-semibold text-[#FFE18A] disabled:opacity-50">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </header>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="relative block">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search labels, anonymous IDs or pages" className="w-full rounded-xl border border-white/[.08] bg-[#11161C] py-3 pl-9 pr-4 text-xs text-white outline-none placeholder:text-white/25 focus:border-[#FFC400]/35" />
        </label>
        <div className="flex items-center gap-3 rounded-xl border border-white/[.08] bg-[#11161C] px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#FFC400]/10 text-[#FFC400]"><Users size={17} /></span>
          <div><p className="text-lg font-bold tabular-nums text-white">{total.toLocaleString("en-IN")}</p><p className="text-[10px] text-white/40">Visitors in retained window</p></div>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</p>}

      <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#11161C]">
        <div className="grid grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(55px,.5fr))] gap-3 border-b border-white/[.07] px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-white/35 sm:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(75px,.55fr))]">
          <span>Visitor profile</span><span>Views</span><span>Sessions</span><span>Enquiries</span><span className="hidden sm:block">Last active</span>
        </div>
        {loading ? <p className="p-8 text-center text-sm text-white/40">Loading visitor profiles…</p> :
          filteredVisitors.length ? filteredVisitors.map((visitor) => (
            <Link key={visitor.visitorId} href={"/admin/analytics/visitors/" + visitor.visitorId} className="grid grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(55px,.5fr))] items-center gap-3 border-b border-white/[.05] px-4 py-4 transition hover:bg-white/[.03] sm:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(75px,.55fr))]">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">{visitor.label || ("Anonymous visitor " + visitor.visitorId.slice(0, 6))}</span>
                <span className="mt-1 block truncate font-mono text-[10px] text-[#FFE18A]/65">{visitor.visitorId}</span>
                <span className="mt-1 block truncate text-[10px] text-white/35">{visitor.source} · {visitor.lastPage}</span>
              </span>
              <span className="text-sm font-semibold tabular-nums text-white">{visitor.pageViews}</span>
              <span className="text-sm tabular-nums text-white/70">{visitor.sessions}</span>
              <span className="text-sm tabular-nums text-white/70">{visitor.enquiries}</span>
              <span className="hidden items-center justify-between gap-2 text-[11px] text-white/40 sm:flex">{formatDate(visitor.lastSeen)} <ArrowUpRight size={13} /></span>
            </Link>
          )) : !loading && <p className="p-10 text-center text-sm text-white/40">{search ? "No visitors match this search across retained profiles." : "No consented visitor activity found in the retained window."}</p>}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] leading-5 text-white/30">
          Showing {visitors.length.toLocaleString("en-IN")} of {total.toLocaleString("en-IN")} visitor profiles. Events are retained for up to 180 days. Each visitor ID is random and remains unchanged when you edit its label.
        </p>
        {hasMore && (
          <button type="button" onClick={() => void load(page + 1, true, search.trim())} disabled={loadingMore} className="inline-flex items-center gap-2 rounded-xl border border-[#FFC400]/25 bg-[#FFC400]/10 px-4 py-2.5 text-xs font-semibold text-[#FFE18A] disabled:opacity-50">
            <RefreshCw size={13} className={loadingMore ? "animate-spin" : ""} /> Load more visitors
          </button>
        )}
      </div>
    </main>
  );
}

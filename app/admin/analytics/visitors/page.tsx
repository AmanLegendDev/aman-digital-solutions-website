"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, RefreshCw, Users } from "lucide-react";

type Visitor = {
  visitorId: string;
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

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function VisitorDirectoryPage() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/analytics/visitors", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not load visitors.");
      setVisitors(result.visitors);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load visitors.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/admin/analytics" className="mb-4 inline-flex items-center gap-2 text-xs text-white/45 hover:text-[#FFC400]"><ArrowLeft size={14} /> Analytics overview</Link>
          <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#FFC400]">Visitor intelligence</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Anonymous visitors</h1>
          <p className="mt-2 text-sm text-white/45">Consent-based browser IDs and recorded website activity. No identity guessing or fingerprinting.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-[#FFC400]/25 px-4 py-2.5 text-xs font-semibold text-[#FFE18A] disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/> Refresh</button>
      </header>

      <div className="flex items-center gap-3 rounded-2xl border border-white/[.08] bg-[#11161C] p-4">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FFC400]/10 text-[#FFC400]"><Users size={18}/></span>
        <div><p className="text-xl font-bold text-white">{visitors.length.toLocaleString("en-IN")}</p><p className="text-xs text-white/40">Visitors in the latest 30-day window (up to 500 shown)</p></div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</p>}
      <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#11161C]">
        <div className="grid grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(65px,.55fr))] gap-3 border-b border-white/[.07] px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-white/35 sm:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(80px,.55fr))]">
          <span>Anonymous profile</span><span>Views</span><span>Sessions</span><span>Enquiries</span><span className="hidden sm:block">Last active</span>
        </div>
        {loading ? <p className="p-8 text-center text-sm text-white/40">Loading visitor profiles…</p> :
          visitors.length ? visitors.map((visitor) => (
            <Link key={visitor.visitorId} href={"/admin/analytics/visitors/" + visitor.visitorId} className="grid grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(65px,.55fr))] items-center gap-3 border-b border-white/[.05] px-4 py-4 transition hover:bg-white/[.03] sm:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(80px,.55fr))]">
              <span className="min-w-0"><span className="block truncate font-mono text-xs text-[#FFE18A]">{visitor.visitorId.slice(0, 18)}…</span><span className="mt-1 block truncate text-[10px] text-white/35">{visitor.source} · {visitor.lastPage}</span></span>
              <span className="text-sm font-semibold tabular-nums text-white">{visitor.pageViews}</span>
              <span className="text-sm tabular-nums text-white/70">{visitor.sessions}</span>
              <span className="text-sm tabular-nums text-white/70">{visitor.enquiries}</span>
              <span className="hidden items-center justify-between gap-2 text-[11px] text-white/40 sm:flex">{formatDate(visitor.lastSeen)} <ArrowUpRight size={13}/></span>
            </Link>
          )) : <p className="p-10 text-center text-sm text-white/40">No consented visitor activity found in this period.</p>}
      </section>
      <p className="text-[11px] leading-5 text-white/30">Profiles are anonymous and based only on events retained in the selected period. Event history is automatically deleted after 180 days. This directory currently shows at most 500 profiles.</p>
    </main>
  );
}

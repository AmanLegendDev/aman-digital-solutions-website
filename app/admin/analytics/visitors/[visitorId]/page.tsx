"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Clock3, Eye, MousePointerClick, Route, Users } from "lucide-react";

type Event = {
  visitorId: string;
  sessionId: string;
  eventName: string;
  pagePath: string;
  referrer?: string;
  utm?: { source?: string; medium?: string; campaign?: string };
  properties?: Record<string, string | number | boolean>;
  createdAt: string;
};
type Profile = {
  visitorId: string; firstSeen: string; lastSeen: string; sessions: number;
  pageViews: number; uniquePages: number; enquiries: number; pages: string[];
};

function prettyEvent(name: string) {
  return name.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function dateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "medium" });
}

export default function AnonymousVisitorProfilePage({ params }: { params: Promise<{ visitorId: string }> }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { visitorId } = await params;
        const response = await fetch("/api/admin/analytics/visitors?visitorId=" + encodeURIComponent(visitorId), { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || "Could not load visitor.");
        setProfile(result.visitor);
        setEvents(result.events || []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load visitor.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [params]);

  if (loading) return <p className="p-10 text-center text-sm text-white/45">Loading anonymous profile…</p>;
  if (error) return <div className="space-y-4"><Link href="/admin/analytics/visitors" className="text-xs text-[#FFE18A]">← Visitor directory</Link><p role="alert" className="rounded-xl border border-red-400/20 p-4 text-sm text-red-200">{error}</p></div>;
  if (!profile) return <div className="space-y-4"><Link href="/admin/analytics/visitors" className="text-xs text-[#FFE18A]">← Visitor directory</Link><p className="rounded-xl border border-white/10 p-6 text-sm text-white/45">No retained activity found for this anonymous ID.</p></div>;

  const metrics = [
    { label: "Page views", value: profile.pageViews, icon: Eye },
    { label: "Sessions", value: profile.sessions, icon: Route },
    { label: "Unique pages", value: profile.uniquePages, icon: Users },
    { label: "Enquiries", value: profile.enquiries, icon: MousePointerClick },
  ];

  return (
    <main className="space-y-7">
      <header>
        <Link href="/admin/analytics/visitors" className="mb-5 inline-flex items-center gap-2 text-xs text-white/45 hover:text-[#FFC400]"><ArrowLeft size={14}/> All visitors</Link>
        <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#FFC400]">Anonymous visitor profile</p>
        <h1 className="mt-2 break-all font-mono text-xl font-bold text-white sm:text-2xl">{profile.visitorId}</h1>
        <p className="mt-2 text-xs text-white/40">First activity in retained window: {dateTime(profile.firstSeen)} · Last seen: {dateTime(profile.lastSeen)}</p>
      </header>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-white/[.08] bg-[#11161C] p-4"><div className="flex items-center justify-between text-white/40"><span className="text-xs">{label}</span><Icon size={15} className="text-[#FFC400]"/></div><p className="mt-3 text-2xl font-bold tabular-nums text-white">{value.toLocaleString("en-IN")}</p></div>)}
      </section>

      <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5">
        <h2 className="font-bold text-white">Pages visited</h2>
        <div className="mt-4 flex flex-wrap gap-2">{profile.pages.map((page) => <span key={page} className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 font-mono text-xs text-white/65">{page}</span>)}</div>
      </section>

      <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5 sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-3"><div><h2 className="font-bold text-white">Activity timeline</h2><p className="mt-1 text-xs text-white/35">{events.length} recorded events · oldest to newest</p></div><Clock3 size={18} className="text-[#FFC400]"/></div>
        {events.length ? <ol className="space-y-0">{events.map((event, index) => <li key={event.sessionId + event.createdAt + index} className="relative grid grid-cols-[18px_minmax(0,1fr)] gap-3 pb-6 last:pb-0">
          <span className="relative flex justify-center"><span className="mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#FFC400] bg-[#11161C]"/>{index !== events.length - 1 && <span className="absolute top-4 h-full w-px bg-white/10"/>}</span>
          <div className="min-w-0"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold capitalize text-white">{prettyEvent(event.eventName)}</p><time className="text-[10px] tabular-nums text-white/35">{dateTime(event.createdAt)}</time></div><p className="mt-1 truncate font-mono text-xs text-[#FFE18A]/80">{event.pagePath}</p><p className="mt-1 text-[10px] text-white/30">Session {event.sessionId.slice(0, 8)}…</p>
            {event.properties && Object.keys(event.properties).length > 0 && <div className="mt-2 flex flex-wrap gap-2">{Object.entries(event.properties).map(([key, value]) => <span key={key} className="rounded-md bg-white/[.04] px-2 py-1 text-[10px] text-white/45">{key.replace(/_/g, " ")}: {String(value)}</span>)}</div>}
            {event.utm?.source && <p className="mt-2 text-[10px] text-white/35">Campaign: {event.utm.source}{event.utm.medium ? " / " + event.utm.medium : ""}{event.utm.campaign ? " / " + event.utm.campaign : ""}</p>}
          </div>
        </li>)}</ol> : <p className="py-8 text-center text-sm text-white/40">No events in the retained date range.</p>}
      </section>
      <p className="text-[11px] leading-5 text-white/30">This is an anonymous, consent-based event history, not a real-world identity. The timeline contains only events the website actually recorded; uninstrumented activity is not inferred.</p>
    </main>
  );
}

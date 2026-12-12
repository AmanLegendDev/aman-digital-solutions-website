"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Clock3,
  Eye,
  LoaderCircle,
  MousePointerClick,
  RefreshCw,
  Route,
  Save,
  Users,
  X,
} from "lucide-react";

type Event = {
  id: string;
  visitorId: string;
  sessionId: string;
  eventName: string;
  pagePath: string;
  referrer?: string;
  utm?: { source?: string; medium?: string; campaign?: string };
  properties?: Record<string, string | number | boolean>;
  createdAt: string;
};

type SessionSummary = {
  sessionId: string;
  firstSeen: string;
  lastSeen: string;
  events: number;
  pageViews: number;
  activeSeconds: number;
  entryPage: string;
  exitPage: string;
  source?: string;
  referrer?: string;
  observedDurationSeconds: number;
};

type Profile = {
  visitorId: string;
  label: string | null;
  firstSeen: string;
  lastSeen: string;
  sessions: number;
  pageViews: number;
  uniquePages: number;
  enquiries: number;
  activeSeconds: number;
  pages: string[];
};

type VisitorResponse = {
  success: boolean;
  visitor: Profile | null;
  sessions: SessionSummary[];
  events: Event[];
  totalEvents: number;
  hasMore: boolean;
  nextCursor: string | null;
  error?: string;
};

function prettyEvent(name: string) {
  return name.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function dateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "medium" });
}

function duration(seconds: number) {
  const safe = Math.max(0, Math.round(seconds || 0));
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;
  return minutes ? minutes + "m " + remaining + "s" : remaining + "s";
}

function getSessionSource(session: SessionSummary) {
  if (session.source) return session.source;
  if (session.referrer) {
    try {
      return new URL(session.referrer).hostname;
    } catch {
      return "Referral";
    }
  }
  return "Direct / unknown";
}

export default function AnonymousVisitorProfilePage({ params }: { params: Promise<{ visitorId: string }> }) {
  const [visitorId, setVisitorId] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [labelInput, setLabelInput] = useState("");
  const [savingLabel, setSavingLabel] = useState(false);
  const [labelMessage, setLabelMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [totalEvents, setTotalEvents] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const load = useCallback(async (id: string, cursor?: string | null, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({ visitorId: id });
      if (cursor) query.set("cursor", cursor);
      const response = await fetch("/api/admin/analytics/visitors?" + query.toString(), {
        cache: "no-store",
        credentials: "same-origin",
      });
      const result = await response.json() as VisitorResponse;
      if (!response.ok || !result.success) throw new Error(result.error || "Could not load visitor.");

      if (!append) {
        setProfile(result.visitor);
        setSessions(result.sessions || []);
        setEvents(result.events || []);
        setLabelInput(result.visitor?.label || "");
      } else {
        setEvents((current) => [...current, ...(result.events || [])]);
      }
      setTotalEvents(result.totalEvents || 0);
      setHasMore(Boolean(result.hasMore));
      setNextCursor(result.nextCursor || null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load visitor.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    params.then(({ visitorId: id }) => {
      if (!active) return;
      setVisitorId(id);
      void load(id);
    }).catch(() => {
      if (active) {
        setError("Could not read visitor ID.");
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [params, load]);

  async function saveLabel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!visitorId || savingLabel) return;

    setSavingLabel(true);
    setLabelMessage("");
    try {
      const response = await fetch("/api/admin/analytics/visitors/" + encodeURIComponent(visitorId) + "/label", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: labelInput }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not save label.");
      setProfile((current) => current ? { ...current, label: result.label } : current);
      setLabelInput(result.label);
      setLabelMessage("Visitor label saved.");
    } catch (caught) {
      setLabelMessage(caught instanceof Error ? caught.message : "Could not save label.");
    } finally {
      setSavingLabel(false);
    }
  }

  async function clearLabel() {
    if (!visitorId || savingLabel) return;
    setSavingLabel(true);
    setLabelMessage("");
    try {
      const response = await fetch("/api/admin/analytics/visitors/" + encodeURIComponent(visitorId) + "/label", {
        method: "DELETE",
        credentials: "same-origin",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not clear label.");
      setProfile((current) => current ? { ...current, label: null } : current);
      setLabelInput("");
      setLabelMessage("Custom label cleared.");
    } catch (caught) {
      setLabelMessage(caught instanceof Error ? caught.message : "Could not clear label.");
    } finally {
      setSavingLabel(false);
    }
  }

  if (loading) return <p className="p-10 text-center text-sm text-white/45">Loading anonymous profile…</p>;
  if (error && !profile) return <div className="space-y-4"><Link href="/admin/analytics/visitors" className="text-xs text-[#FFE18A]">← Visitor directory</Link><p role="alert" className="rounded-xl border border-red-400/20 p-4 text-sm text-red-200">{error}</p></div>;
  if (!profile) return <div className="space-y-4"><Link href="/admin/analytics/visitors" className="text-xs text-[#FFE18A]">← Visitor directory</Link><p className="rounded-xl border border-white/10 p-6 text-sm text-white/45">No retained activity found for this anonymous ID.</p></div>;

  const metrics = [
    { label: "Page views", value: profile.pageViews, icon: Eye },
    { label: "Sessions", value: profile.sessions, icon: Route },
    { label: "Unique pages", value: profile.uniquePages, icon: Users },
    { label: "Enquiries", value: profile.enquiries, icon: MousePointerClick },
    { label: "Estimated active time", value: profile.activeSeconds, icon: Clock3 },
  ];

  return (
    <main className="space-y-7">
      <header>
        <Link href="/admin/analytics/visitors" className="mb-5 inline-flex items-center gap-2 text-xs text-white/45 hover:text-[#FFC400]"><ArrowLeft size={14} /> All visitors</Link>
        <p className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#FFC400]">Anonymous visitor profile</p>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{profile.label || ("Anonymous visitor " + profile.visitorId.slice(0, 6))}</h1>
        <p className="mt-2 break-all font-mono text-xs text-[#FFE18A]/75">{profile.visitorId}</p>
        <p className="mt-2 text-xs text-white/40">First activity in retained window: {dateTime(profile.firstSeen)} · Last seen: {dateTime(profile.lastSeen)}</p>
      </header>

      <section className="rounded-2xl border border-[#FFC400]/15 bg-[#11161C] p-5 sm:p-6">
        <div className="mb-4"><h2 className="font-bold text-white">Your visitor label</h2><p className="mt-1 text-xs leading-5 text-white/40">Assign any short name or internal label to recognise this anonymous profile in the admin dashboard. This does not change the generated visitor ID or reveal the visitor’s real identity.</p></div>
        <form onSubmit={saveLabel} className="flex flex-col gap-3 sm:flex-row">
          <input value={labelInput} onChange={(event) => setLabelInput(event.target.value)} maxLength={50} placeholder="e.g. Shimla restaurant lead, Visitor A" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080D12] px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-[#FFC400]/40" />
          <button type="submit" disabled={savingLabel || labelInput.trim().length < 2} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-5 py-3 text-xs font-bold text-black disabled:opacity-50">
            {savingLabel ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />} Save label
          </button>
          {profile.label && <button type="button" onClick={() => void clearLabel()} disabled={savingLabel} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-xs font-semibold text-white/60 hover:text-white disabled:opacity-50">
            <X size={14} /> Clear
          </button>}
        </form>
        {labelMessage && <p role="status" className="mt-3 text-xs text-white/55">{labelMessage}</p>}
        <p className="mt-3 text-[10px] text-white/30">Labels are restricted to administrators. Do not store contact details in this field.</p>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-white/[.08] bg-[#11161C] p-4">
            <div className="flex items-center justify-between text-white/40"><span className="text-xs">{label}</span><Icon size={15} className="text-[#FFC400]" /></div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-white">{label === "Estimated active time" ? duration(value) : value.toLocaleString("en-IN")}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5">
        <h2 className="font-bold text-white">Pages visited</h2>
        <div className="mt-4 flex flex-wrap gap-2">{profile.pages.map((page) => <span key={page} className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 font-mono text-xs text-white/65">{page}</span>)}</div>
      </section>

      <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="font-bold text-white">Sessions</h2><p className="mt-1 text-xs text-white/35">Latest {sessions.length} sessions · up to 100 shown</p></div><Route size={18} className="text-[#FFC400]" /></div>
        {sessions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead><tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-white/35"><th className="pb-3 pr-4">Session</th><th className="pb-3 pr-4">Start</th><th className="pb-3 pr-4">Observed span</th><th className="pb-3 pr-4">Active estimate</th><th className="pb-3 pr-4">Entry page</th><th className="pb-3 pr-4">Exit page</th><th className="pb-3 pr-4">Source</th><th className="pb-3">Events</th></tr></thead>
              <tbody>{sessions.map((item) => (
                <tr key={item.sessionId} className="border-b border-white/[.05] last:border-0">
                  <td className="py-3 pr-4 font-mono text-[#FFE18A]/75">{item.sessionId.slice(0, 8)}…</td>
                  <td className="py-3 pr-4 whitespace-nowrap text-white/55">{dateTime(item.firstSeen)}</td>
                  <td className="py-3 pr-4 text-white/65">{duration(item.observedDurationSeconds)}</td>
                  <td className="py-3 pr-4 text-[#FFE18A]/75">{duration(item.activeSeconds)}</td>
                  <td className="max-w-[160px] truncate py-3 pr-4 font-mono text-white/55">{item.entryPage}</td>
                  <td className="max-w-[160px] truncate py-3 pr-4 font-mono text-white/55">{item.exitPage}</td>
                  <td className="max-w-[160px] truncate py-3 pr-4 text-white/45">{getSessionSource(item)}</td>
                  <td className="py-3 text-white/65">{item.events} <span className="text-white/30">/ {item.pageViews} views</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="py-6 text-center text-sm text-white/35">No session data found in this date range.</p>}
        <p className="mt-4 text-[10px] leading-5 text-white/30">Observed span is the time between the first and last recorded event. It is not a precise measure of attention or active time. Sessions use the 30-minute inactivity rule.</p>
      </section>

      <section className="rounded-2xl border border-white/[.08] bg-[#11161C] p-5 sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div><h2 className="font-bold text-white">Activity timeline</h2><p className="mt-1 text-xs text-white/35">{events.length.toLocaleString("en-IN")} of {totalEvents.toLocaleString("en-IN")} recorded events · newest to oldest</p></div>
          <Clock3 size={18} className="text-[#FFC400]" />
        </div>
        {events.length ? (
          <ol className="space-y-0">
            {events.map((event, index) => (
              <li key={event.id} className="relative grid grid-cols-[18px_minmax(0,1fr)] gap-3 pb-6 last:pb-0">
                <span className="relative flex justify-center"><span className="mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#FFC400] bg-[#11161C]" />{index !== events.length - 1 && <span className="absolute top-4 h-full w-px bg-white/10" />}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-white">{prettyEvent(event.eventName)}</p><time className="text-[10px] tabular-nums text-white/35">{dateTime(event.createdAt)}</time></div>
                  <p className="mt-1 truncate font-mono text-xs text-[#FFE18A]/80">{event.pagePath}</p>
                  <p className="mt-1 text-[10px] text-white/30">Session {event.sessionId.slice(0, 8)}…</p>
                  {event.properties && Object.keys(event.properties).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">{Object.entries(event.properties).map(([key, value]) => <span key={key} className="rounded-md bg-white/[.04] px-2 py-1 text-[10px] text-white/45">{key.replace(/_/g, " ")}: {String(value)}</span>)}</div>
                  )}
                  {event.utm?.source && <p className="mt-2 text-[10px] text-white/35">Campaign: {event.utm.source}{event.utm.medium ? " / " + event.utm.medium : ""}{event.utm.campaign ? " / " + event.utm.campaign : ""}</p>}
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="py-8 text-center text-sm text-white/40">No events in the retained date range.</p>}

        {hasMore && nextCursor && (
          <div className="mt-6 flex justify-center">
            <button type="button" onClick={() => void load(visitorId, nextCursor, true)} disabled={loadingMore} className="inline-flex items-center gap-2 rounded-xl border border-[#FFC400]/25 bg-[#FFC400]/10 px-4 py-2.5 text-xs font-semibold text-[#FFE18A] disabled:opacity-50">
              <RefreshCw size={13} className={loadingMore ? "animate-spin" : ""} /> Load older activity
            </button>
          </div>
        )}
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</p>}
      <p className="text-[11px] leading-5 text-white/30">This is an anonymous, consent-based event history, not a real-world identity. Timeline pages load in batches of 100. Only events the website actually recorded are shown; uninstrumented activity is not inferred.</p>
    </main>
  );
}

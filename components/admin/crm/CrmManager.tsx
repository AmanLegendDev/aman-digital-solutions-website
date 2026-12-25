"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, Clock3, Eye, Mail, MessageCircle, Phone, Search, Trash2, UserRound, X } from "lucide-react";
import { deleteContactInquiry, deleteProjectBooking, updateContactInquiry, updateProjectBooking, setOfferBookingConfirmation, retryLeadNotification } from "@/actions/admin-crm.actions";

type Kind = "booking" | "inquiry";
type RecordItem = Record<string, any>;
const bookingStatuses = ["NEW", "REVIEWING", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED", "REJECTED"];
const inquiryStatuses = ["new", "contacted", "in-progress", "completed", "archived"];
const labels: Record<string, string> = { NEW: "New", REVIEWING: "Reviewing", CONTACTED: "Contacted", IN_PROGRESS: "In progress", CONVERTED: "Converted", CLOSED: "Closed", REJECTED: "Rejected", new: "New", contacted: "Contacted", "in-progress": "In progress", completed: "Completed", archived: "Archived" };
const dateLabel = (value?: string) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function CrmManager({ kind, records, counts }: { kind: Kind; records: RecordItem[]; counts: { _id: string; count: number }[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [viewing, setViewing] = useState<RecordItem | null>(null);
  const [busy, startTransition] = useTransition();
  const isBooking = kind === "booking";
  const statuses = isBooking ? bookingStatuses : inquiryStatuses;
  const title = isBooking ? "Project bookings" : "Contact inquiries";
  const description = isBooking ? "Every Start a Project submission, from first contact to conversion." : "Messages received through the website contact form.";
  const filtered = useMemo(() => records.filter(item => {
    const haystack = isBooking ? [item.requestId, item.fullName, item.companyName, item.email, item.phone, item.location, item.projectDescription] : [item.name, item.email, item.phone, item.company, item.service, item.message];
    return (status === "all" || item.status === status) && haystack.some(value => String(value ?? "").toLowerCase().includes(query.toLowerCase()));
  }), [records, status, query, isBooking]);
  const total = records.length;
  const fresh = records.filter(item => isBooking ? item.status === "NEW" : item.status === "new").length;
  const active = records.filter(item => isBooking ? ["REVIEWING","CONTACTED","IN_PROGRESS"].includes(item.status) : ["contacted","in-progress"].includes(item.status)).length;

  function save(item: RecordItem, form: HTMLFormElement) {
    const data = new FormData(form);
    const payload = { id: String(item._id), status: String(data.get("status")), adminNotes: String(data.get("adminNotes") || ""), followUpAt: String(data.get("followUpAt") || "") };
    startTransition(async () => {
      const result = isBooking ? await updateProjectBooking(payload) : await updateContactInquiry(payload);
      if (!result.success) { window.alert(result.error); return; }
      router.refresh();
    });
  }

  function confirmOffer(item: RecordItem) {
    const confirmed = !item.offerConfirmedAt;
    const message = confirmed
      ? "Confirm that the written scope and required advance have been received. This uses one offer slot."
      : "Release this confirmed offer slot? Only do this after the cancellation is agreed.";
    if (!window.confirm(message)) return;
    startTransition(async () => {
      const result = await setOfferBookingConfirmation(String(item._id), confirmed);
      if (!result.success) { window.alert(result.error); return; }
      router.refresh();
    });
  }

  function retryNotification(item: RecordItem) {
    if (!window.confirm("Send an admin-only reminder for this saved record? Check your inbox first; no new enquiry or customer email will be created.")) return;
    startTransition(async () => {
      const result = await retryLeadNotification(kind, String(item._id));
      router.refresh();
      if (!result.success) window.alert(result.error);
    });
  }

  function remove(item: RecordItem) {
    const who = isBooking ? item.fullName : item.name;
    if (!window.confirm(`Delete this ${kind} from the database? This cannot be undone.\n\n${who}`)) return;
    startTransition(async () => {
      const result = isBooking ? await deleteProjectBooking(String(item._id)) : await deleteContactInquiry(String(item._id));
      if (!result.success) { window.alert(result.error); return; }
      router.refresh();
    });
  }

  return <div className="space-y-7">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">ADS / CRM</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1><p className="mt-2 max-w-2xl text-sm text-white/45">{description}</p></div>
      <div className="rounded-xl border border-white/10 bg-white/[.03] px-4 py-2 text-xs text-white/55">Updated live from MongoDB</div>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      {[{label:"Total records",value:total,icon:UserRound},{label:"New / unread",value:fresh,icon:MessageCircle},{label:"Being handled",value:active,icon:Clock3}].map(card => {const Icon=card.icon;return <div key={card.label} className="relative min-h-[132px] overflow-hidden rounded-2xl border border-[#252525] bg-[#0B0B0B] p-5 shadow-[0_8px_24px_rgba(0,0,0,.16)]"><div className="flex items-center justify-between text-xs text-white/45"><span>{card.label}</span><Icon size={16}/></div><p className="mt-3 text-4xl font-black tracking-tight tabular-nums text-[#FFC400]">{card.value.toLocaleString("en-IN")}</p></div>;})}
    </div>
    <div className="flex flex-col gap-3 rounded-2xl border border-[#252525] bg-[#0B0B0B] p-3 shadow-lg sm:flex-row">
      <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3"><Search size={16} className="text-white/35"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, phone, request..." className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-white/25"/></label>
      <select value={status} onChange={e=>setStatus(e.target.value)} className="h-11 rounded-xl border border-white/10 bg-[#171B20] px-3 text-sm text-white outline-none"><option value="all">All statuses</option>{statuses.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select>
      <div className="flex items-center px-3 text-xs text-white/40">{filtered.length} of {total} records</div>
    </div>
    {filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center"><MessageCircle className="mx-auto text-white/25" size={28}/><h2 className="mt-4 font-medium">No records found</h2><p className="mt-1 text-sm text-white/40">Try changing the search or status filter.</p></div> :
      <div className="space-y-4">{filtered.map(item => {
        const person = isBooking ? item.fullName : item.name;
        const email = item.email;
        const phone = item.phone;
        return <article key={String(item._id)} className="overflow-hidden rounded-2xl border border-[#252525] bg-[#0B0B0B] shadow-[0_10px_30px_rgba(0,0,0,.18)] transition hover:border-[#FFC400]/30">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[.07] bg-gradient-to-r from-[#14171B] to-[#0B0B0B] p-5 md:flex-row md:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-base font-semibold">{person || "Unnamed contact"}</h2><span className="rounded-full border border-[#FFC400]/30 bg-[#FFC400]/15 px-2.5 py-1 text-[10px] font-bold text-[#FFE18A]">{labels[item.status] || item.status}</span><button type="button" onClick={()=>setViewing(item)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#FFC400]/30 bg-[#FFC400]/10 px-3 text-[11px] font-semibold text-[#FFE18A] hover:bg-[#FFC400]/20"><Eye size={13}/> View all details</button>{isBooking && <span className="text-[10px] text-[#FFE18A]/70">{item.requestId}</span>}</div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/50"><span className="inline-flex items-center gap-1.5"><Mail size={13}/>{email}</span>{phone && <a className="inline-flex items-center gap-1.5 hover:text-[#FFC400]" href={`tel:${phone}`}><Phone size={13}/>{phone}</a>}<span className="inline-flex items-center gap-1.5"><CalendarClock size={13}/>{dateLabel(item.createdAt)}</span></div>
              {isBooking ? <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-white/30">Company / location</p><p className="mt-1 text-white/75">{[item.companyName,item.location].filter(Boolean).join(" · ") || "—"}</p></div><div><p className="text-white/30">Project type</p><p className="mt-1 text-white/75">{item.projectType?.replaceAll("_"," ") || "—"}</p></div><div><p className="text-white/30">Budget / timeline</p><p className="mt-1 text-white/75">{item.budgetRange?.replaceAll("_"," ") || "—"} · {item.timeline?.replaceAll("_"," ") || "—"}</p></div><div><p className="text-white/30">Lead source</p><p className="mt-1 text-white/75">{item.leadSource || "—"}</p></div></div> : <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3"><div><p className="text-white/30">Company</p><p className="mt-1 text-white/75">{item.company || "—"}</p></div><div><p className="text-white/30">Service / budget</p><p className="mt-1 text-white/75">{item.service || "—"} · {item.budget || "—"}</p></div><div><p className="text-white/30">Follow-up</p><p className="mt-1 text-white/75">{dateLabel(item.followUpAt)}</p></div></div>}
              <div className="mt-4 rounded-xl bg-black/20 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-white/30">{isBooking ? "Project brief" : "Message"}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/75">{isBooking ? item.projectDescription : item.message}</p></div>
            </div>
          </div>
          {item.notificationStatus && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3 text-xs text-white/65">
            <span role="status">Email notification: {item.notificationStatus === "accepted" ? "accepted by email provider" : item.notificationStatus === "failed" ? "failed — follow up from this saved record" : "pending or unverified — check your inbox and this saved record"}.</span>
            {item.notificationStatus !== "accepted" && <button type="button" disabled={busy} onClick={() => retryNotification(item)} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold hover:text-[#FFC400] disabled:opacity-50">Retry admin reminder</button>}
          </div>}
          {isBooking && item.offerId && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
            <div><p className="text-xs font-semibold text-white">{item.offerTitle || "Offer enquiry"}</p>
              <p className="mt-1 text-[11px] text-white/55">{item.offerConfirmedAt ? "Confirmed slot" : item.offerClaimedAt ? "Legacy reservation — check recorded capacity" : "Enquiry only — no slot reserved"}</p></div>
            {(!item.offerClaimedAt || item.offerConfirmedAt) && <button type="button" disabled={busy} onClick={() => confirmOffer(item)} className="rounded-lg border border-[#FFC400]/30 px-3 py-2 text-xs font-semibold text-[#FFC400] disabled:opacity-50">{item.offerConfirmedAt ? "Release slot" : "Confirm paid booking"}</button>}
          </div>}
          <form onSubmit={e=>{e.preventDefault();save(item,e.currentTarget);}} className="grid gap-3 p-5 md:grid-cols-[180px_1fr_190px_auto] md:items-end">
            <label className="text-[11px] text-white/45">Status<select name="status" defaultValue={item.status} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#171B20] px-3 text-sm text-white outline-none">{statuses.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label>
            <label className="text-[11px] text-white/45">Internal notes<textarea name="adminNotes" defaultValue={item.adminNotes || ""} rows={2} placeholder="Call notes, requirements, next action..." className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none placeholder:text-white/20"/></label>
            <label className="text-[11px] text-white/45">Follow-up date<input name="followUpAt" type="date" defaultValue={item.followUpAt ? new Date(item.followUpAt).toISOString().slice(0,10) : ""} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#171B20] px-3 text-sm text-white outline-none"/></label>
            <div className="flex gap-2"><button disabled={busy} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-4 text-xs font-bold text-black transition hover:bg-[#ffda54] disabled:opacity-50"><Check size={15}/> Save</button><button type="button" disabled={busy} onClick={()=>remove(item)} aria-label="Delete record" className="grid h-11 w-11 place-items-center rounded-xl border border-red-400/20 text-red-300 hover:bg-red-400/10 disabled:opacity-50"><Trash2 size={15}/></button></div>
          </form>
        </article>;
      })}</div>
    }
    {viewing && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setViewing(null);}}><section role="dialog" aria-modal="true" aria-label="Full enquiry details" className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-[#FFC400]/35 bg-[#17191D] shadow-2xl"><header className="flex items-start justify-between border-b border-[#FFC400]/20 bg-gradient-to-r from-[#332A0C] to-[#17191D] p-5"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#FFC400]">Complete record</p><h2 className="mt-1 text-xl font-bold text-white">{isBooking ? viewing.fullName : viewing.name}</h2></div><button onClick={()=>setViewing(null)} aria-label="Close details" className="rounded-lg border border-white/15 p-2 text-white/70 hover:bg-white/10"><X size={17}/></button></header><div className="max-h-[68vh] overflow-y-auto p-5"><div className="grid gap-3 sm:grid-cols-2">{Object.entries(viewing).filter(([key])=>!["_id","__v"].includes(key)).map(([key,value])=><div key={key} className="min-w-0 rounded-xl border border-white/10 bg-[#0E1013] p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[#FFE18A]">{key.replace(/([A-Z])/g," $1")}</p><pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-6 text-white/80">{value===null||value===undefined||value===""?"—":typeof value==="object"?JSON.stringify(value,null,2):String(value)}</pre></div>)}</div></div></section></div>}
    <p className="text-center text-[11px] text-white/35">Showing up to 250 most recent records. Deletion is permanent.</p>
  </div>;
}

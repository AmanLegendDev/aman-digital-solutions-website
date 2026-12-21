"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft, ArrowUpRight, BadgeCheck, Banknote, Check, CircleDollarSign,
  Clock3, CreditCard, Download, Eye, FilePlus2, FileText, Layers3, Plus,
  ReceiptText, Search, Settings2, ShieldCheck, Trash2, X,
} from "lucide-react";
import {
  cancelInvoice, createBillingProfile, createInvoice, updateInvoice, createInvoiceShareLink, recordInvoicePayment,
  toggleBillingProfile,
} from "@/actions/billing.actions";
import InvoiceNotesEditor from "./InvoiceNotesEditor";
import CloudinaryImageUploader from "@/components/admin/media/CloudinaryImageUploader";
import "./billing-print.css";

type Profile = {
  _id: string; name: string; slug: string; provider: string; category: string;
  description: string; defaultAmount: number; currency: "INR" | "USD";
  billingCycle: string; variableAmount: boolean; active: boolean; sortOrder: number;
};
type Item = { serviceName?: string; description: string; profileId: string; category: string; quantity: number; unitPrice: number; amount?: number; billingPeriod: string };
type Payment = { amount: number; paidAt: string; method: string; reference?: string; note?: string };
type Invoice = {
  _id: string; invoiceNumber: string; kind: "invoice" | "estimate"; clientName: string;
  companyName?: string; email?: string; phone?: string; address?: string; projectName?: string;
  projectUrl?: string; issueDate: string; dueDate?: string; billingPeriodStart?: string;
  billingPeriodEnd?: string; currency: "INR" | "USD"; items: Item[]; subtotal: number;
  discount: number; taxRate: number; taxLabel: string; taxAmount: number; total: number;
  amountPaid: number; balanceDue: number; status: string; displayStatus?: string;
  notesHtml?: string; terms?: string; internalNotes?: string; overviewHtml?: string;
  proofImages?: { url: string; publicId?: string }[]; payments?: Payment[];
  paymentQrUrl?: string; paymentQrPublicId?: string; paymentUpiId?: string; paymentPhone?: string;
};
type Stats = { total: number; pending: number; overdue: number; paid: number; collected: number; outstanding: number };
type Props = { initialData: { profiles: Profile[]; invoices: Invoice[]; stats: Stats } };

const today = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const emptyItem = (): Item => ({ serviceName: "", description: "", profileId: "", category: "other", quantity: 1, unitPrice: 0, billingPeriod: "" });
const money = (value: number, currency: "INR" | "USD" = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value || 0));
const DEFAULT_PROJECT_OVERVIEW = `<h2>Project scope and delivery</h2><p>Describe what was built, the key features delivered, integrations, handover items and what is included in this project.</p><h2>Infrastructure and third-party services</h2><h3>Bunny.net — Object Storage and CDN</h3><p>Bunny Storage keeps project media and static files in cloud storage. Bunny CDN delivers those files through its edge network so visitors can load images and assets efficiently without repeatedly requesting them from the application server. Depending on the products and plan enabled, the bill can vary with stored data (GB-month), CDN bandwidth delivered (GB, with region-dependent rates), requests or additional services. Record the actual storage, delivery region/traffic, billing period and current unit rates from the Bunny dashboard before quoting.</p><h3>MongoDB Atlas — Managed database</h3><p>MongoDB Atlas hosts the application's database and manages database infrastructure. Charges depend on the selected cluster tier and cloud region, running time, storage, backups and any applicable data transfer or add-ons. Record the cluster name/tier, provider region, storage and billing period, and use the actual Atlas invoice or cost dashboard rather than assuming a universal flat rate.</p><h3>Application hosting and deployment</h3><p>Hosting runs the application and its server-side services. Document the provider, plan, CPU/RAM/storage allocation, included bandwidth, renewal date, taxes and whether the amount is a promotional first-term price or the regular renewal price.</p><h2>Usage and rate schedule</h2><p>Replace the placeholders below with measured usage and verified provider rates for this project's billing period. Do not present a placeholder or estimate as a provider-confirmed charge.</p><table><tbody><tr><th>Service</th><th>What it covers</th><th>Usage / billing unit</th><th>Verified unit rate</th><th>Estimated amount</th></tr><tr><td>Bunny Storage</td><td>Stored project media</td><td>GB-month: [actual usage]</td><td>[dashboard rate]</td><td>[usage × rate]</td></tr><tr><td>Bunny CDN</td><td>Media delivery to visitors</td><td>GB by region: [actual usage]</td><td>[regional rate]</td><td>[usage × rate]</td></tr><tr><td>MongoDB Atlas</td><td>Database cluster and storage</td><td>[tier / hours / storage]</td><td>[Atlas invoice rate]</td><td>[verified amount]</td></tr><tr><td>Hosting</td><td>Application server / deployment</td><td>[plan / billing period]</td><td>[provider renewal rate]</td><td>[verified amount]</td></tr></tbody></table><h2>How the costs are calculated</h2><p>For usage-based services, calculate each component separately: measured billable usage × the unit rate applicable to that usage and region, plus any minimums, add-ons and taxes. Add fixed plan charges for the same billing period. Convert currencies only using the documented exchange rate and date. The invoice line items above calculate quantity × rate automatically; keep the usage unit and billing period in each line description.</p><h2>Why the final amount can change</h2><p>Infrastructure rates are not automatically fixed. The amount can change when storage grows, website traffic or CDN delivery increases, visitors are served from different regions, database resources or backups change, a provider changes its pricing, a promotion expires, taxes apply, or currency exchange rates move. An estimate is a forecast based on the usage and rates recorded on its issue date—not a guarantee of the next provider invoice.</p><h2>ADS professional fees and third-party costs</h2><p>Where possible, separate third-party pass-through costs (hosting, storage, database and other provider invoices) from Aman Digital Solutions' professional service fees (development, management, maintenance and support). This makes it clear what is paid to an infrastructure provider and what is charged for ADS work. Any material change should be explained before the client is billed.</p>`;
const dateLabel = (value?: string) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const field = "h-11 w-full rounded-xl border border-white/10 bg-[#090C10] px-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#FFC400]/55 focus:ring-2 focus:ring-[#FFC400]/10";
const label = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[.12em] text-white/45";
const buttonPrimary = "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-4 text-sm font-bold text-[#17130A] shadow-[0_8px_24px_rgba(255,196,0,.12)] transition hover:bg-[#ffda45] disabled:cursor-not-allowed disabled:opacity-50";
const buttonSecondary = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 text-xs font-semibold text-white/75 transition hover:border-[#FFC400]/30 hover:text-[#FFC400] disabled:opacity-50";

function statusLabel(status: string) {
  if (status === "overdue") return "Overdue";
  if (status === "partially-paid") return "Partially paid";
  return status.charAt(0).toUpperCase() + status.slice(1);
}
function statusClass(status: string) {
  if (status === "paid") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
  if (status === "overdue") return "border-rose-500/25 bg-rose-500/10 text-rose-300";
  if (status === "partially-paid") return "border-sky-500/25 bg-sky-500/10 text-sky-300";
  if (status === "cancelled") return "border-white/10 bg-white/5 text-white/35";
  return "border-amber-500/25 bg-amber-500/10 text-amber-200";
}

export default function BillingCenter({ initialData }: Props) {
  const router = useRouter();
  const [profiles, setProfiles] = useState(initialData.profiles);
  const [invoices, setInvoices] = useState(initialData.invoices);
  const [stats, setStats] = useState(initialData.stats);
  const [section, setSection] = useState<"overview" | "invoices" | "profiles">("overview");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [preview, setPreview] = useState<Invoice | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [paymentFor, setPaymentFor] = useState<Invoice | null>(null);
  const [profileFormOpen, setProfileFormOpen] = useState(false);

  useEffect(() => {
    setProfiles(initialData.profiles);
    setInvoices(initialData.invoices);
    setStats(initialData.stats);
  }, [initialData]);

  const [form, setForm] = useState({
    kind: "invoice", clientName: "", companyName: "", email: "", phone: "", address: "",
    projectName: "", projectUrl: "", issueDate: today(), dueDate: "", billingPeriodStart: "",
    billingPeriodEnd: "", currency: "INR", discount: "0", taxRate: "0", taxLabel: "Tax",
    notesHtml: "<p>Thank you for choosing Aman Digital Solutions.</p>",
    overviewHtml: DEFAULT_PROJECT_OVERVIEW,
    terms: "Payment is due by the date mentioned above. Please contact us if you have any questions about this document.",
    internalNotes: "", paymentUpiId: "", paymentPhone: "",
  });
  const [items, setItems] = useState<Item[]>([emptyItem()]);
  const [proofImages, setProofImages] = useState<{ url: string; publicId?: string }[]>([]);
  const [paymentQr, setPaymentQr] = useState<{ url: string; publicId?: string } | undefined>(undefined);
  const [profileForm, setProfileForm] = useState({ name: "", provider: "", slug: "", category: "other", description: "", defaultAmount: "0", billingCycle: "monthly", variableAmount: false, currency: "INR" });
  const [paymentForm, setPaymentForm] = useState({ amount: "", paidAt: today(), method: "Bank transfer", reference: "", note: "" });

  const activeProfiles = profiles.filter(profile => profile.active);
  const filteredInvoices = useMemo(() => invoices.filter(invoice => {
    const haystack = [invoice.invoiceNumber, invoice.clientName, invoice.companyName, invoice.projectName, invoice.email].join(" ").toLowerCase();
    const status = invoice.displayStatus || invoice.status;
    return haystack.includes(query.toLowerCase()) && (filter === "all" || status === filter);
  }), [invoices, query, filter]);

  const subtotal = items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitPrice) || 0), 0);
  const discount = Math.min(subtotal, Math.max(0, Number(form.discount) || 0));
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = taxable * Math.max(0, Number(form.taxRate) || 0) / 100;
  const total = taxable + taxAmount;

  function patchForm(key: string, value: string) { setForm(current => ({ ...current, [key]: value })); }
  function patchItem(index: number, key: keyof Item, value: string | number) {
    setItems(current => current.map((item, i) => i === index ? { ...item, [key]: value } : item));
  }
  function applyProfile(index: number, profileId: string) {
    const profile = activeProfiles.find(item => item._id === profileId);
    if (!profile) { patchItem(index, "profileId", ""); return; }
    setItems(current => current.map((item, i) => i === index ? {
      ...item, profileId, serviceName: profile.name, description: profile.description || "", category: profile.category,
      unitPrice: profile.defaultAmount, billingPeriod: profile.billingCycle === "usage-based" ? "Actual usage" : "",
    } : item));
  }
  function addProfileLine(profile: Profile) {
    setItems(current => [...current, {
      serviceName: profile.name, description: profile.description || "", profileId: profile._id, category: profile.category,
      quantity: 1, unitPrice: profile.defaultAmount,
      billingPeriod: profile.billingCycle === "usage-based" ? "Actual usage" : "",
    }]);
  }
  function resetForm() {
    setEditingId(null);
    setForm({
      kind: "invoice", clientName: "", companyName: "", email: "", phone: "", address: "",
      projectName: "", projectUrl: "", issueDate: today(), dueDate: "", billingPeriodStart: "",
      billingPeriodEnd: "", currency: "INR", discount: "0", taxRate: "0", taxLabel: "Tax",
      notesHtml: "<p>Thank you for choosing Aman Digital Solutions.</p>",
      overviewHtml: DEFAULT_PROJECT_OVERVIEW,
      terms: "Payment is due by the date mentioned above. Please contact us if you have any questions about this document.",
      internalNotes: "", paymentUpiId: "", paymentPhone: "",
    });
    setItems([emptyItem()]);
    setProofImages([]);
    setPaymentQr(undefined);
    setError("");
  }

  function generateBill(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setSuccess("");
    if (!form.clientName.trim()) { setError("Client name is required."); return; }
    if (!items.length || items.some(item => !(item.serviceName || "").trim() || !item.description.trim() || Number(item.quantity) <= 0 || Number(item.unitPrice) < 0)) {
      setError("Please enter a service name and description for every bill item."); return;
    }
    startTransition(async () => {
      const result = editingId ? await updateInvoice(editingId, { ...form, items, proofImages, paymentQrUrl: paymentQr?.url || "", paymentQrPublicId: paymentQr?.publicId || "" }) : await createInvoice({ ...form, items, proofImages, paymentQrUrl: paymentQr?.url || "", paymentQrPublicId: paymentQr?.publicId || "" });
      if (!result.success || !result.invoice) { setError(result.error || "Unable to create invoice."); return; }
      const invoice = JSON.parse(JSON.stringify(result.invoice)) as Invoice;
      setInvoices(current => editingId ? current.map(item => item._id === invoice._id ? invoice : item) : [invoice, ...current]);
      setEditingId(null);
      setPreview(invoice);
      setCreating(false);
      setSection("invoices");
      setSuccess(editingId ? "Document updated successfully." : "Your document has been generated and saved.");
      router.refresh();
    });
  }



  function shareInvoice(invoice: Invoice) {
    const shareWindow = window.open("about:blank", "_blank");
    startTransition(async () => {
      const result = await createInvoiceShareLink(invoice._id);
      if (!result.success || !result.token) {
        if (shareWindow) shareWindow.close();
        setError(result.error || "Could not create a client share link.");
        return;
      }
      const url = window.location.origin + "/bill/" + result.token;
      setShareUrl(url);
      const message = "Hello " + invoice.clientName + ", here is your " + invoice.kind + " " + invoice.invoiceNumber + ": " + url;
      const whatsappUrl = "https://wa.me/?text=" + encodeURIComponent(message);
      if (shareWindow) shareWindow.location.href = whatsappUrl;
    });
  }

  function editInvoice(invoice: Invoice) {
    if (invoice.status === "cancelled") { setError("Cancelled documents cannot be edited."); return; }
    setPreview(null); setEditingId(invoice._id);
    setForm({
      kind: invoice.kind, clientName: invoice.clientName || "", companyName: invoice.companyName || "",
      email: invoice.email || "", phone: invoice.phone || "", address: invoice.address || "",
      projectName: invoice.projectName || "", projectUrl: invoice.projectUrl || "",
      issueDate: invoice.issueDate ? new Date(invoice.issueDate).toISOString().slice(0,10) : today(),
      dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().slice(0,10) : "",
      billingPeriodStart: invoice.billingPeriodStart ? new Date(invoice.billingPeriodStart).toISOString().slice(0,10) : "",
      billingPeriodEnd: invoice.billingPeriodEnd ? new Date(invoice.billingPeriodEnd).toISOString().slice(0,10) : "",
      currency: invoice.currency, discount: String(invoice.discount || 0), taxRate: String(invoice.taxRate || 0),
      taxLabel: invoice.taxLabel || "Tax", notesHtml: invoice.notesHtml || "",
      overviewHtml: invoice.overviewHtml || "", terms: invoice.terms || "", internalNotes: invoice.internalNotes || "",
      paymentUpiId: invoice.paymentUpiId || "", paymentPhone: invoice.paymentPhone || "",
    });
    setPaymentQr(invoice.paymentQrUrl ? { url: invoice.paymentQrUrl, publicId: invoice.paymentQrPublicId || undefined } : undefined);
    setItems(invoice.items.map(item => ({ ...item, profileId: item.profileId || "", quantity: Number(item.quantity), unitPrice: Number(item.unitPrice), billingPeriod: item.billingPeriod || "" })));
    setProofImages(invoice.proofImages || []); setSection("invoices"); setCreating(true); setError(""); setSuccess("");
  }

  function submitProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    startTransition(async () => {
      const result = await createBillingProfile(profileForm);
      if (!result.success) { setError(result.error || "Could not create profile."); return; }
      setProfiles(current => [...current, JSON.parse(JSON.stringify(result.profile)) as Profile].sort((a,b) => a.sortOrder - b.sortOrder));
      setProfileForm({ name: "", provider: "", slug: "", category: "other", description: "", defaultAmount: "0", billingCycle: "monthly", variableAmount: false, currency: "INR" });
      setProfileFormOpen(false);
      setSuccess("Billing profile saved.");
      router.refresh();
    });
  }

  function toggleProfile(profile: Profile) {
    startTransition(async () => {
      const result = await toggleBillingProfile(profile._id, !profile.active);
      if (!result.success) { setError(result.error || "Could not update profile."); return; }
      setProfiles(current => current.map(item => item._id === profile._id ? { ...item, active: !item.active } : item));
      router.refresh();
    });
  }

  function markInvoicePaid(invoice: Invoice) {
    if (invoice.kind !== "invoice" || invoice.status === "paid" || invoice.status === "cancelled" || invoice.balanceDue <= 0) return;
    const confirmed = window.confirm(`Confirm you have received ${money(invoice.balanceDue, invoice.currency)} for ${invoice.invoiceNumber}? This will mark the invoice as paid.`);
    if (!confirmed) return;
    startTransition(async () => {
      const result = await recordInvoicePayment(invoice._id, { amount: invoice.balanceDue, paidAt: today(), method: "UPI / manually verified" });
      if (!result.success) { setError(result.error || "Could not update payment status."); return; }
      setSuccess(`${invoice.invoiceNumber} marked as paid.`);
      router.refresh();
    });
  }

  function submitPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paymentFor) return;
    startTransition(async () => {
      const result = await recordInvoicePayment(paymentFor._id, paymentForm);
      if (!result.success) { setError(result.error || "Payment could not be recorded."); return; }
      setPaymentFor(null);
      setPaymentForm({ amount: "", paidAt: today(), method: "Bank transfer", reference: "", note: "" });
      setSuccess("Payment recorded.");
      router.refresh();
    });
  }

  function downloadPdf() {
    if (!preview) return;
    const previousTitle = document.title;
    document.title = preview.invoiceNumber + "-" + preview.clientName.trim().replace(/[^a-z0-9]+/gi, "-");
    window.print();
    document.title = previousTitle;
  }

  function voidInvoice(invoice: Invoice) {
    if (!window.confirm("Cancel " + invoice.invoiceNumber + "? This action will remain in the billing history.")) return;
    startTransition(async () => {
      const result = await cancelInvoice(invoice._id);
      if (!result.success) { setError(result.error || "Unable to cancel this document."); return; }
      setInvoices(current => current.map(item => item._id === invoice._id ? { ...item, status: "cancelled", displayStatus: "cancelled" } : item));
      if (preview?._id === invoice._id) setPreview({ ...invoice, status: "cancelled", displayStatus: "cancelled" });
      router.refresh();
    });
  }

  const dueStatus = preview?.displayStatus || preview?.status || "pending";

  return (
    <main className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">Aman Digital Solutions / Finance workspace</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Billing &amp; Invoices</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/45">Create polished client invoices, manage recurring infrastructure charges and track payments from one place.</p>
        </div>
        <button type="button" className={buttonPrimary} onClick={() => { resetForm(); setCreating(true); setSection("invoices"); }}>
          <FilePlus2 size={16}/> Generate new bill
        </button>
      </header>

      {success && <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[.07] px-4 py-3 text-sm text-emerald-300"><Check size={16}/>{success}<button type="button" className="ml-auto" onClick={() => setSuccess("")}><X size={15}/></button></div>}
      {error && <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[.07] px-4 py-3 text-sm text-rose-300"><X size={16}/>{error}<button type="button" className="ml-auto" onClick={() => setError("")}><X size={15}/></button></div>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total documents" value={String(stats.total)} detail="All invoices and estimates" icon={ReceiptText}/>
        <MetricCard label="Outstanding (INR)" value={money(stats.outstanding)} detail={stats.pending + " awaiting payment"} icon={CircleDollarSign}/>
        <MetricCard label="Collected (INR)" value={money(stats.collected)} detail="Payments recorded" icon={Banknote}/>
        <MetricCard label="Overdue" value={String(stats.overdue)} detail="Past their due date" icon={Clock3} danger={stats.overdue > 0}/>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-white/[.08] pb-3">
        {(["overview", "invoices", "profiles"] as const).map(tab => (
          <button key={tab} type="button" onClick={() => { setCreating(false); setSection(tab); }} className={"rounded-xl px-4 py-2.5 text-xs font-semibold capitalize transition " + (section === tab ? "bg-[#FFC400] text-[#17130A]" : "text-white/45 hover:bg-white/[.05] hover:text-white")}>
            {tab === "profiles" ? "Billing profiles" : tab === "invoices" ? "All bills & invoices" : "Overview"}
          </button>
        ))}
        <span className="ml-auto hidden items-center gap-1.5 text-[10px] text-white/30 sm:flex"><ShieldCheck size={13}/> Admin-only workspace</span>
      </div>

      {creating ? (
        <form onSubmit={generateBill} className="space-y-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div><button type="button" onClick={() => setCreating(false)} className="mb-2 inline-flex items-center gap-1 text-xs text-white/45 hover:text-[#FFC400]"><ArrowLeft size={14}/> Back to bills</button><h2 className="text-xl font-semibold text-white">{editingId ? "Edit existing document" : "Create a new document"}</h2><p className="mt-1 text-xs text-white/40">Add client details, billable services and payment terms.</p></div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] p-1">
              {(["invoice", "estimate"] as const).map(kind => <button key={kind} type="button" onClick={() => patchForm("kind", kind)} className={"rounded-lg px-3 py-2 text-xs font-semibold capitalize " + (form.kind === kind ? "bg-[#FFC400] text-[#17130A]" : "text-white/45")}>{kind}</button>)}
            </div>
          </div>

          <section className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-4 shadow-xl sm:p-6">
            <SectionHeading number="01" title="Client & project details" subtitle="Who is this document for?"/>
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Field label="Client name *"><input required maxLength={120} className={field} value={form.clientName} onChange={e=>patchForm("clientName",e.target.value)} placeholder="e.g. Ankit Sharma"/></Field>
              <Field label="Business / company"><input className={field} maxLength={160} value={form.companyName} onChange={e=>patchForm("companyName",e.target.value)} placeholder="Company name"/></Field>
              <Field label="Project / website"><input className={field} maxLength={180} value={form.projectName} onChange={e=>patchForm("projectName",e.target.value)} placeholder="e.g. Mechanic Near You"/></Field>
              <Field label="Email address"><input type="email" className={field} value={form.email} onChange={e=>patchForm("email",e.target.value)} placeholder="client@example.com"/></Field>
              <Field label="Phone / WhatsApp"><input className={field} value={form.phone} onChange={e=>patchForm("phone",e.target.value)} placeholder="+91 ..."/></Field>
              <Field label="Website URL"><input type="url" className={field} value={form.projectUrl} onChange={e=>patchForm("projectUrl",e.target.value)} placeholder="https://example.com"/></Field>
              <div className="md:col-span-2 xl:col-span-3"><Field label="Billing address"><textarea rows={2} className={field + " h-auto py-3"} value={form.address} onChange={e=>patchForm("address",e.target.value)} placeholder="Street, city, state, postal code"/></Field></div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-4 shadow-xl sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <SectionHeading number="02" title="Billable items" subtitle="Use a saved billing profile or enter a custom service."/>
              <button type="button" className={buttonSecondary} onClick={()=>setItems(current=>[...current,emptyItem()])}><Plus size={14}/> Add custom item</button>
            </div>
            <div className="mt-5 space-y-3">
              {items.map((item,index)=><div key={index} className="rounded-xl border border-white/[.08] bg-[#080B0F] p-3 sm:p-4">
                <div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-[.15em] text-[#FFC400]">Item {String(index+1).padStart(2,"0")}</span>{items.length>1&&<button type="button" aria-label="Remove item" onClick={()=>setItems(current=>current.filter((_,i)=>i!==index))} className="rounded-lg p-2 text-white/30 hover:bg-rose-500/10 hover:text-rose-300"><Trash2 size={14}/></button>}</div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-12">
                  <div className="xl:col-span-4"><label className={label}>Saved profile</label><select className={field} value={item.profileId} onChange={e=>applyProfile(index,e.target.value)}><option value="">Custom line item</option>{activeProfiles.map(profile=><option key={profile._id} value={profile._id}>{profile.name}</option>)}</select></div>
                  <div className="xl:col-span-3"><Field label="Service name *"><input required maxLength={160} className={field} value={item.serviceName || ""} onChange={e=>patchItem(index,"serviceName",e.target.value)} placeholder="e.g. VPS Hosting"/></Field></div><div className="xl:col-span-3"><Field label="Description / details *"><input required maxLength={500} className={field} value={item.description} onChange={e=>patchItem(index,"description",e.target.value)} placeholder="Plan, coverage, billing details…"/></Field></div>
                  <div className="xl:col-span-2"><Field label="Billing period"><input className={field} value={item.billingPeriod} onChange={e=>patchItem(index,"billingPeriod",e.target.value)} placeholder="Dec 2026"/></Field></div>
                  <div className="xl:col-span-1"><Field label="Qty"><input type="number" min="0.01" step="0.01" className={field} value={item.quantity} onChange={e=>patchItem(index,"quantity",Number(e.target.value))}/></Field></div>
                  <div className="xl:col-span-1"><Field label="Rate"><input type="number" min="0" step="0.01" className={field} value={item.unitPrice} onChange={e=>patchItem(index,"unitPrice",Number(e.target.value))}/></Field></div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/[.06] pt-3"><span className="text-[11px] text-white/35">Line total</span><strong className="text-sm tabular-nums text-white">{money((Number(item.quantity)||0)*(Number(item.unitPrice)||0),form.currency as "INR"|"USD")}</strong></div>
              </div>)}
            </div>
            {activeProfiles.length>0&&<div className="mt-4 flex flex-wrap gap-2"><span className="mr-1 self-center text-[10px] text-white/35">Quick add:</span>{activeProfiles.map(profile=><button key={profile._id} type="button" onClick={()=>addProfileLine(profile)} className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-white/55 transition hover:border-[#FFC400]/35 hover:text-[#FFC400]">+ {profile.name}</button>)}</div>}
          </section>

          <section className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-4 shadow-xl sm:p-6">
            <SectionHeading number="03" title="Project overview & attachments" subtitle="Document the actual project, infrastructure, usage, pricing assumptions and delivery. This becomes a dedicated section in the PDF."/>
            <div className="mt-5 space-y-5">
              <div>
                <label className={label}>Full project overview</label>
                <InvoiceNotesEditor value={form.overviewHtml} onChange={value=>patchForm("overviewHtml",value)}/>
                <p className="mt-2 text-[11px] leading-5 text-white/35">Use headings, rich text and tables to explain Bunny storage/CDN, MongoDB, hosting, usage units, rate sources, expected costs and why charges may vary. Only include rates you have verified.</p>
              </div>
              <div className="space-y-3">
                <div><p className="text-sm font-medium text-white/80">Project images</p><p className="mt-1 text-xs text-white/35">Upload up to 8 screenshots or delivery images. They appear as a clean image gallery in the PDF without a proof/evidence heading.</p></div>
                {proofImages.length>0&&<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{proofImages.map((image,index)=><div key={image.publicId||image.url} className="relative overflow-hidden rounded-xl border border-white/10"><img src={image.url} alt="Project attachment" className="aspect-[4/3] w-full object-cover"/><button type="button" onClick={()=>setProofImages(current=>current.filter((_,i)=>i!==index))} className="absolute right-2 top-2 rounded-lg bg-black/75 p-2 text-white hover:bg-rose-600" aria-label="Remove image"><Trash2 size={14}/></button></div>)}</div>}
                {proofImages.length<8&&<CloudinaryImageUploader label="Add project image" description="JPG, PNG, WebP or AVIF · Maximum 5MB each." onChange={image=>{if(image)setProofImages(current=>current.length<8?[...current,image]:current);}}/>}
                <p className="text-[10px] text-white/30">{proofImages.length} of 8 images added</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-4 shadow-xl sm:p-6">
            <SectionHeading number="04" title="Dates, currency & totals" subtitle="Set the billing dates and review calculations before generating."/>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Issue date *"><input required type="date" className={field} value={form.issueDate} onChange={e=>patchForm("issueDate",e.target.value)}/></Field>
              <Field label="Payment due date"><input type="date" className={field} value={form.dueDate} onChange={e=>patchForm("dueDate",e.target.value)}/></Field>
              <Field label="Currency"><select className={field} value={form.currency} onChange={e=>patchForm("currency",e.target.value)}><option value="INR">INR — Indian Rupee</option><option value="USD">USD — US Dollar</option></select></Field>
              <Field label="Discount amount"><input type="number" min="0" step="0.01" className={field} value={form.discount} onChange={e=>patchForm("discount",e.target.value)}/></Field>
              <Field label="Tax label"><input className={field} value={form.taxLabel} onChange={e=>patchForm("taxLabel",e.target.value)} placeholder="GST / Tax"/></Field>
              <Field label="Tax rate (%)"><input type="number" min="0" max="100" step="0.01" className={field} value={form.taxRate} onChange={e=>patchForm("taxRate",e.target.value)}/></Field>
              <Field label="Billing period from"><input type="date" className={field} value={form.billingPeriodStart} onChange={e=>patchForm("billingPeriodStart",e.target.value)}/></Field>
              <Field label="Billing period to"><input type="date" className={field} value={form.billingPeriodEnd} onChange={e=>patchForm("billingPeriodEnd",e.target.value)}/></Field>
            </div>
            <div className="mt-5 ml-auto max-w-md rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[.04] p-4">
              <TotalRow label="Subtotal" value={money(subtotal,form.currency as "INR"|"USD")}/>
              <TotalRow label="Discount" value={"− "+money(discount,form.currency as "INR"|"USD")}/>
              {Number(form.taxRate)>0&&<TotalRow label={form.taxLabel+" ("+form.taxRate+"%)"} value={money(taxAmount,form.currency as "INR"|"USD")}/>}
              <div className="my-3 border-t border-[#FFC400]/15"/>
              <div className="flex items-end justify-between"><span className="text-xs font-semibold text-white/65">Grand total</span><strong className="text-2xl font-black tracking-tight text-[#FFC400]">{money(total,form.currency as "INR"|"USD")}</strong></div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-4 shadow-xl sm:p-6">
            <SectionHeading number="05" title="Client payment details" subtitle="These details appear on the shared invoice. Admin payment controls remain private."/>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
              <div className="space-y-3">
                <CloudinaryImageUploader label="UPI payment QR code" description="Upload your bank or UPI app QR image (PNG/JPG/WebP, up to 5MB)." value={paymentQr} onChange={setPaymentQr}/>
              </div>
              <div className="space-y-4">
                <Field label="UPI ID"><input className={field} maxLength={120} value={form.paymentUpiId} onChange={e=>patchForm("paymentUpiId",e.target.value)} placeholder="yourname@bank" autoComplete="off"/></Field>
                <Field label="Payment contact number"><input className={field} maxLength={40} value={form.paymentPhone} onChange={e=>patchForm("paymentPhone",e.target.value)} placeholder="+91 ..." inputMode="tel"/></Field>
                <p className="text-[11px] leading-5 text-white/35">Only the QR, UPI ID and payment contact number are visible to the client. Your internal payment status controls and notes are never shown on the shared bill.</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-4 shadow-xl sm:p-6">
            <SectionHeading number="06" title="Notes & payment terms" subtitle="Add a polished message that appears on the client document."/>
            <div className="mt-5 space-y-4">
              <div><label className={label}>Client-facing notes</label><InvoiceNotesEditor value={form.notesHtml} onChange={value=>patchForm("notesHtml",value)}/></div>
              <Field label="Terms & conditions"><textarea rows={3} className={field+" h-auto py-3"} value={form.terms} onChange={e=>patchForm("terms",e.target.value)} placeholder="Payment terms, scope notes, exclusions..."/></Field>
              <Field label="Private admin notes — not printed"><textarea rows={2} className={field+" h-auto py-3"} value={form.internalNotes} onChange={e=>patchForm("internalNotes",e.target.value)} placeholder="Internal reference only"/></Field>
            </div>
          </section>

          <div className="sticky bottom-3 z-20 flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#101419]/95 p-3 shadow-2xl backdrop-blur sm:flex-row sm:items-center sm:px-5">
            <div><p className="text-[10px] uppercase tracking-[.15em] text-white/35">Document total</p><p className="text-xl font-bold text-[#FFC400]">{money(total,form.currency as "INR"|"USD")}</p></div>
            <div className="flex gap-2"><button type="button" className={buttonSecondary} onClick={()=>setCreating(false)}>Cancel</button><button type="submit" disabled={busy||!form.clientName.trim()||items.length===0} className={buttonPrimary}>{busy?<span className="animate-pulse">Saving…</span>:<><FileText size={15}/> {editingId ? "Save changes & preview" : "Generate &amp; preview"}</>}</button></div>
          </div>
        </form>
      ) : section === "profiles" ? (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-xl font-semibold">Billing profiles</h2><p className="mt-1 text-xs text-white/40">Reusable service presets. Change the rate on each invoice when actual usage or provider pricing changes.</p></div><button type="button" className={buttonPrimary} onClick={()=>setProfileFormOpen(value=>!value)}><Plus size={15}/> Add profile</button></div>
          {profileFormOpen&&<form onSubmit={submitProfile} className="grid gap-3 rounded-2xl border border-[#FFC400]/20 bg-[#0B0E12] p-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Profile name *"><input required className={field} value={profileForm.name} onChange={e=>setProfileForm({...profileForm,name:e.target.value,slug:e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")})} placeholder="e.g. VPS Hosting"/></Field>
            <Field label="Provider *"><input required className={field} value={profileForm.provider} onChange={e=>setProfileForm({...profileForm,provider:e.target.value})} placeholder="Provider name"/></Field>
            <Field label="Default amount"><input type="number" min="0" step="0.01" className={field} value={profileForm.defaultAmount} onChange={e=>setProfileForm({...profileForm,defaultAmount:e.target.value})}/></Field>
            <Field label="Category"><select className={field} value={profileForm.category} onChange={e=>setProfileForm({...profileForm,category:e.target.value})}>{["hosting","database","storage","maintenance","development","marketing","other"].map(x=><option key={x} value={x}>{x}</option>)}</select></Field>
            <Field label="Billing cycle"><select className={field} value={profileForm.billingCycle} onChange={e=>setProfileForm({...profileForm,billingCycle:e.target.value})}>{["one-time","monthly","yearly","usage-based"].map(x=><option key={x} value={x}>{x}</option>)}</select></Field>
            <Field label="Description"><input className={field} value={profileForm.description} onChange={e=>setProfileForm({...profileForm,description:e.target.value})} placeholder="What does this cover?"/></Field>
            <label className="flex items-center gap-2 text-xs text-white/60"><input type="checkbox" checked={profileForm.variableAmount} onChange={e=>setProfileForm({...profileForm,variableAmount:e.target.checked})} className="accent-[#FFC400]"/> Variable / usage-based amount</label>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3"><button type="button" className={buttonSecondary} onClick={()=>setProfileFormOpen(false)}>Cancel</button><button disabled={busy} className={buttonPrimary}><Check size={14}/> Save profile</button></div>
          </form>}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{profiles.map(profile=><article key={profile._id} className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-5 transition hover:border-[#FFC400]/25"><div className="flex items-start justify-between gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[.07] text-[#FFC400]"><Layers3 size={18}/></div><span className={"rounded-full border px-2.5 py-1 text-[10px] font-semibold "+(profile.active?"border-emerald-500/20 bg-emerald-500/10 text-emerald-300":"border-white/10 bg-white/5 text-white/35")}>{profile.active?"Active":"Archived"}</span></div><h3 className="mt-4 font-semibold text-white">{profile.name}</h3><p className="mt-1 text-xs text-white/40">{profile.provider} · {profile.category} · {profile.billingCycle}</p><p className="mt-3 min-h-9 text-xs leading-5 text-white/45">{profile.description}</p><div className="mt-4 flex items-center justify-between border-t border-white/[.07] pt-4"><div><p className="text-[10px] text-white/35">Default rate</p><p className="mt-1 font-bold text-[#FFC400]">{profile.variableAmount?"Variable":money(profile.defaultAmount,profile.currency)}</p></div><button type="button" disabled={busy} onClick={()=>toggleProfile(profile)} className={buttonSecondary}>{profile.active?"Archive":"Activate"}</button></div></article>)}</div>
        </section>
      ) : (
        <section className="space-y-4">
          {section === "overview"&&<div className="grid gap-4 lg:grid-cols-[1.3fr_.7fr]">
            <div className="rounded-2xl border border-white/[.09] bg-gradient-to-br from-[#171A1F] to-[#0B0E12] p-5 sm:p-6"><div className="flex items-center gap-2 text-[#FFC400]"><BadgeCheck size={17}/><span className="text-[10px] font-bold uppercase tracking-[.18em]">Billing workspace</span></div><h2 className="mt-4 max-w-xl text-2xl font-semibold leading-tight">Every client bill, clearly organised. Every payment, easy to track.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/45">Generate client-ready invoices and estimates, save reusable billing profiles and keep a reliable record of outstanding balances.</p><button type="button" className={buttonPrimary+" mt-5"} onClick={()=>{resetForm();setCreating(true);setSection("invoices");}}><FilePlus2 size={15}/> Create a bill</button></div>
            <div className="rounded-2xl border border-white/[.09] bg-[#0B0E12] p-5"><div className="flex items-center gap-2 text-white/65"><Settings2 size={16}/><h3 className="text-sm font-semibold">Quick setup</h3></div><div className="mt-4 space-y-3">{[{label:"Saved billing profiles",value:profiles.length},{label:"Active profiles",value:activeProfiles.length},{label:"Documents stored",value:invoices.length}].map(item=><div key={item.label} className="flex justify-between border-b border-white/[.06] pb-3 text-xs"><span className="text-white/40">{item.label}</span><strong className="text-white">{item.value}</strong></div>)}</div><button type="button" onClick={()=>setSection("profiles")} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#FFC400]">Manage profiles <ArrowUpRight size={13}/></button></div>
          </div>}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-xl font-semibold">{section==="overview"?"Recent bills":"All bills & invoices"}</h2><p className="mt-1 text-xs text-white/40">Preview, edit, download, record payments or cancel an unpaid invoice.</p></div><div className="flex flex-wrap gap-2"><label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#0B0E12] px-3 sm:flex-none"><Search size={14} className="text-white/35"/><input value={query} onChange={e=>setQuery(e.target.value)} className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/25" placeholder="Search client or invoice"/></label><select value={filter} onChange={e=>setFilter(e.target.value)} className="h-10 rounded-xl border border-white/10 bg-[#0B0E12] px-3 text-xs text-white outline-none"><option value="all">All statuses</option>{["pending","partially-paid","overdue","paid","cancelled"].map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></div></div>
          {filteredInvoices.length===0?<div className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center"><ReceiptText size={30} className="mx-auto text-white/25"/><h3 className="mt-4 font-semibold">No bills yet</h3><p className="mt-1 text-xs text-white/40">Generate your first professional client invoice.</p><button type="button" onClick={()=>{resetForm();setCreating(true);}} className={buttonPrimary+" mt-5"}><Plus size={14}/> Generate first bill</button></div>:
            <div className="overflow-hidden rounded-2xl border border-white/[.09] bg-[#0B0E12]"><div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="border-b border-white/[.08] bg-white/[.025]"><tr>{["Document","Client / project","Issue date","Due date","Amount","Status","Actions"].map(x=><th key={x} className="px-4 py-3 text-[10px] font-bold uppercase tracking-[.13em] text-white/35">{x}</th>)}</tr></thead><tbody className="divide-y divide-white/[.06]">{filteredInvoices.map(invoice=>{const status=invoice.displayStatus||invoice.status;return <tr key={invoice._id} className="transition hover:bg-white/[.025]"><td className="px-4 py-4"><p className="text-xs font-bold text-[#FFE18A]">{invoice.invoiceNumber}</p><p className="mt-1 text-[10px] uppercase text-white/30">{invoice.kind}</p></td><td className="px-4 py-4"><p className="text-sm font-medium text-white">{invoice.clientName}</p><p className="mt-1 text-[11px] text-white/35">{invoice.projectName||invoice.companyName||"—"}</p></td><td className="px-4 py-4 text-xs text-white/55">{dateLabel(invoice.issueDate)}</td><td className="px-4 py-4 text-xs text-white/55">{dateLabel(invoice.dueDate)}</td><td className="px-4 py-4"><p className="text-sm font-bold text-white">{money(invoice.total,invoice.currency)}</p>{invoice.balanceDue<invoice.total&&<p className="mt-1 text-[10px] text-white/35">Due {money(invoice.balanceDue,invoice.currency)}</p>}</td><td className="px-4 py-4"><span className={"inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold "+statusClass(status)}>{statusLabel(status)}</span></td><td className="px-4 py-4"><div className="flex items-center gap-1"><button type="button" title="Preview invoice" onClick={()=>setPreview(invoice)} className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:bg-[#FFC400]/10 hover:text-[#FFC400]"><Eye size={15}/></button><button type="button" title="Edit document" onClick={()=>editInvoice(invoice)} className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:bg-sky-500/10 hover:text-sky-300"><FileText size={15}/></button>{invoice.kind==="invoice"&&invoice.status!=="paid"&&invoice.status!=="cancelled"&&<><button type="button" title="Record payment" onClick={()=>{setPaymentFor(invoice);setPaymentForm({...paymentForm,amount:String(invoice.balanceDue)});}} className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:bg-emerald-500/10 hover:text-emerald-300"><CreditCard size={15}/></button><button type="button" title="Mark paid after verifying receipt" onClick={()=>markInvoicePaid(invoice)} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:bg-emerald-500/10 hover:text-emerald-300"><Check size={15}/></button></>}{invoice.status!=="paid"&&invoice.status!=="cancelled"&&invoice.amountPaid===0&&<button type="button" title="Cancel document" onClick={()=>voidInvoice(invoice)} className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:bg-rose-500/10 hover:text-rose-300"><X size={15}/></button>}</div></td></tr>})}</tbody></table></div><div className="border-t border-white/[.06] px-4 py-3 text-[10px] text-white/30">Showing {filteredInvoices.length} of {invoices.length} documents · all saved documents</div></div>}
        </section>
      )}

      {preview&&<div className="fixed inset-0 z-[100] flex flex-col bg-[#05070A]/95 backdrop-blur-md">
        <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B0E12] px-4 py-3 sm:px-6"><div className="flex items-center gap-3"><button type="button" aria-label="Close preview" onClick={()=>setPreview(null)} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-white/65 hover:border-[#FFC400]/40 hover:text-[#FFC400]"><X size={17}/></button><div><p className="text-sm font-semibold text-white">{preview.invoiceNumber}</p><p className="text-[10px] text-white/35">{preview.clientName} · {preview.kind}</p></div></div><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={()=>editInvoice(preview)} className={buttonSecondary}><FileText size={14}/> Edit bill</button><button type="button" onClick={()=>shareInvoice(preview)} disabled={busy} className={buttonSecondary}>Share bill on WhatsApp</button><span className={"rounded-full border px-2.5 py-1 text-[10px] font-semibold "+statusClass(dueStatus)}>{statusLabel(dueStatus)}</span><button type="button" onClick={downloadPdf} className={buttonPrimary}><Download size={15}/> Download PDF</button></div></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-8">{shareUrl&&<div className="no-print mx-auto mb-3 flex max-w-[820px] flex-wrap items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200"><span className="min-w-0 flex-1 break-all">{shareUrl}</span><button type="button" onClick={()=>navigator.clipboard.writeText(shareUrl)} className="rounded-lg bg-white/10 px-3 py-2 font-semibold">Copy link</button><button type="button" onClick={()=>setShareUrl("")} aria-label="Dismiss share link" className="p-2"><X size={14}/></button></div>}<article id="invoice-summary" className="invoice-print-area mx-auto min-h-[297mm] w-full max-w-[210mm] rounded-sm bg-white p-6 text-slate-900 shadow-2xl sm:p-10">
          <div className="flex flex-col justify-between gap-6 border-b-2 border-[#10243A] pb-6 sm:flex-row sm:items-start">
            <div className="flex items-center gap-3"><div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1"><Image src="/logo.png" alt="Aman Digital Solutions" width={56} height={56} unoptimized className="h-full w-full object-contain"/></div><div><h2 className="text-lg font-extrabold tracking-tight text-[#10243A]">AMAN DIGITAL SOLUTIONS</h2><p className="mt-1 text-[10px] font-medium uppercase tracking-[.18em] text-slate-500">Web development · Digital solutions</p><p className="mt-2 text-[10px] text-slate-500">Shimla, Himachal Pradesh, India</p><p className="text-[10px] text-slate-500">amandigitalsolutions.com</p></div></div>
            <div className="sm:text-right"><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#176B87]">{preview.kind==="estimate"?"ESTIMATE":"INVOICE"}</p><h1 className="mt-1 text-2xl font-black tracking-tight text-[#10243A]">{preview.invoiceNumber}</h1><p className="mt-2 text-xs text-slate-500">Issue date: <strong className="text-slate-800">{dateLabel(preview.issueDate)}</strong></p><p className="text-xs text-slate-500">Due date: <strong className="text-slate-800">{dateLabel(preview.dueDate)}</strong></p></div>
          </div>
          
          <div className="mt-7 grid gap-5 sm:grid-cols-2"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-slate-400">Billed to</p><h3 className="mt-2 text-base font-bold text-[#10243A]">{preview.clientName}</h3>{preview.companyName&&<p className="text-xs text-slate-600">{preview.companyName}</p>}{preview.email&&<p className="mt-1 text-xs text-slate-600">{preview.email}</p>}{preview.phone&&<p className="text-xs text-slate-600">{preview.phone}</p>}{preview.address&&<p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-600">{preview.address}</p>}</div><div className="sm:text-right"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-slate-400">Project / service</p><h3 className="mt-2 text-base font-bold text-[#10243A]">{preview.projectName||"Professional services"}</h3>{preview.projectUrl&&<p className="mt-1 break-all text-xs text-[#176B87]">{preview.projectUrl}</p>}{(preview.billingPeriodStart||preview.billingPeriodEnd)&&<p className="mt-2 text-xs text-slate-500">Billing period: {dateLabel(preview.billingPeriodStart)} – {dateLabel(preview.billingPeriodEnd)}</p>}</div></div>
          <div className="invoice-mobile-line-slider mt-8 sm:hidden"><div className="mb-2 flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Bill items</p><span className="text-[10px] text-slate-400">Swipe →</span></div><div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3" style={{scrollbarWidth:"thin"}}>{preview.items.map((item,index)=><article key={index} className="w-[86%] min-w-[86%] snap-center rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[.14em] text-[#176B87]">Service {String(index+1).padStart(2,"0")}</p><h4 className="mt-1 break-words text-sm font-bold text-[#10243A]">{item.serviceName || "Service"}</h4><p className="mt-2 break-words text-xs leading-5 text-slate-600">{item.description || "—"}</p>{item.billingPeriod&&<p className="mt-2 text-[10px] text-slate-400">{item.billingPeriod}</p>}</div><span className="shrink-0 rounded-full bg-[#EEF5F8] px-2 py-1 text-[10px] font-bold text-[#176B87]">{index+1}/{preview.items.length}</span></div><div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3"><div><p className="text-[9px] uppercase tracking-wide text-slate-400">Qty</p><p className="mt-1 text-xs font-semibold text-slate-700">{item.quantity}</p></div><div><p className="text-[9px] uppercase tracking-wide text-slate-400">Rate</p><p className="mt-1 text-xs font-semibold text-slate-700">{money(item.unitPrice,preview.currency)}</p></div></div><div className="mt-3 flex items-center justify-between rounded-lg bg-[#EEF5F8] px-3 py-2"><span className="text-[10px] font-bold uppercase tracking-wide text-[#10243A]">Amount</span><strong className="text-sm text-[#10243A]">{money(item.amount ?? item.quantity*item.unitPrice,preview.currency)}</strong></div></article>)}</div></div><div className="invoice-desktop-line-table mt-8 hidden overflow-hidden rounded-xl border border-slate-200 sm:block print:block"><table className="w-full text-left"><thead className="bg-[#10243A] text-white"><tr><th className="px-3 py-3 text-[9px] font-bold uppercase tracking-[.12em] sm:px-4">Service</th><th className="px-3 py-3 text-[9px] font-bold uppercase tracking-[.12em] sm:px-4">Description</th><th className="px-2 py-3 text-right text-[9px] font-bold uppercase tracking-[.12em]">Qty</th><th className="px-2 py-3 text-right text-[9px] font-bold uppercase tracking-[.12em]">Rate</th><th className="px-3 py-3 text-right text-[9px] font-bold uppercase tracking-[.12em] sm:px-4">Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{preview.items.map((item,index)=><tr key={index}><td className="px-3 py-3 sm:px-4"><p className="text-xs font-bold text-[#10243A]">{item.serviceName || "Service"}</p></td><td className="px-3 py-3 sm:px-4"><p className="text-xs text-slate-700">{item.description || "—"}</p>{item.billingPeriod&&<p className="mt-1 text-[9px] text-slate-400">{item.billingPeriod}</p>}</td><td className="px-2 py-3 text-right text-xs text-slate-600">{item.quantity}</td><td className="px-2 py-3 text-right text-xs text-slate-600">{money(item.unitPrice,preview.currency)}</td><td className="px-3 py-3 text-right text-xs font-semibold text-slate-800 sm:px-4">{money(item.amount ?? (item.quantity * item.unitPrice),preview.currency)}</td></tr>)}</tbody></table></div>
          <div className="mt-5 ml-auto max-w-[280px] space-y-2"><PrintTotal label="Subtotal" value={money(preview.subtotal,preview.currency)}/>{preview.discount>0&&<PrintTotal label="Discount" value={"− "+money(preview.discount,preview.currency)}/>}{preview.taxRate>0&&<PrintTotal label={preview.taxLabel+" ("+preview.taxRate+"%)"} value={money(preview.taxAmount,preview.currency)}/>}<div className="border-t border-slate-200 pt-3"><div className="flex items-end justify-between"><span className="text-xs font-bold text-[#10243A]">Total</span><strong className="text-xl font-black text-[#10243A]">{money(preview.total,preview.currency)}</strong></div></div>{preview.amountPaid>0&&<PrintTotal label="Amount paid" value={money(preview.amountPaid,preview.currency)}/>}<div className="rounded-lg bg-[#EEF5F8] px-3 py-3"><div className="flex items-end justify-between"><span className="text-xs font-bold text-[#10243A]">Balance due</span><strong className="text-lg font-black text-[#176B87]">{money(preview.balanceDue,preview.currency)}</strong></div></div></div>
          {(preview.paymentQrUrl||preview.paymentUpiId||preview.paymentPhone)&&<section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5"><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#176B87]">Secure payment details</p><h3 className="mt-1 text-lg font-black text-[#10243A]">Pay Aman Digital Solutions</h3>{preview.paymentUpiId&&<p className="mt-3 text-xs text-slate-600">UPI ID <strong className="select-all text-[#10243A]">{preview.paymentUpiId}</strong></p>}{preview.paymentPhone&&<p className="mt-1 text-xs text-slate-600">Payment contact <strong className="text-[#10243A]">{preview.paymentPhone}</strong></p>}<p className="mt-3 text-[10px] leading-5 text-slate-500">Please verify the beneficiary name and amount in your UPI app before confirming payment.</p></div>{preview.paymentQrUrl&&<div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 text-center"><img src={preview.paymentQrUrl} alt="UPI payment QR code" className="h-36 w-36 object-contain"/><p className="mt-2 text-[9px] font-semibold uppercase tracking-wide text-slate-500">Scan to pay</p></div>}</div></section>}
          {preview.notesHtml&&<div className="mt-8 border-t border-slate-100 pt-5"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Additional notes</p><div className="invoice-client-notes mt-2 text-xs leading-6 text-slate-600" dangerouslySetInnerHTML={{__html:preview.notesHtml}}/></div>}
          {preview.proofImages && preview.proofImages.length>0 && <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">{preview.proofImages.map((image,index)=><button type="button" key={image.publicId||image.url||index} onClick={()=>setLightboxIndex(index)} className="group overflow-hidden rounded-lg border border-slate-200 text-left focus:outline-none focus:ring-2 focus:ring-[#176B87]"><img src={image.url} alt={"Project attachment "+(index+1)} className="h-32 w-full object-cover transition group-hover:scale-[1.03] print:break-inside-avoid"/></button>)}</div>}
          {preview.terms&&<div className="mt-5"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Terms &amp; conditions</p><p className="mt-2 whitespace-pre-line text-[10px] leading-5 text-slate-500">{preview.terms}</p></div>}
          <div className="invoice-keep mt-10 border-t border-slate-200 pt-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-bold text-[#10243A]">Thank you for your business.</p><p className="mt-1 text-[10px] text-slate-400">Prepared by Aman Digital Solutions · Shimla, India</p></div><div className="text-left sm:text-right"><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#176B87]">Professional digital solutions</p><p className="mt-1 text-[10px] text-slate-400">amandigitalsolutions.com</p></div></div></div>
          {preview.payments&&preview.payments.length>0&&<div className="mt-6 border-t border-slate-100 pt-4"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Payment history</p>{preview.payments.map((payment,index)=><p key={index} className="mt-1 text-[10px] text-slate-500">{dateLabel(payment.paidAt)} · {payment.method} · {money(payment.amount,preview.currency)}</p>)}</div>}
          <div className="no-print mt-8 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-center text-[9px] text-slate-400">Preview only · Internal notes and admin controls are never included in this document.</div>
          {preview.overviewHtml&&<section id="project-overview" className="invoice-project-overview mt-12 border-t-2 border-[#10243A] pt-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#176B87]">Project documentation</p><h2 className="mt-2 text-2xl font-black tracking-tight text-[#10243A]">Full Project Overview</h2><p className="mt-2 text-xs text-slate-500">{preview.projectName||"Project"} · {preview.clientName}</p></div><a href="#invoice-summary" className="no-print shrink-0 text-[10px] font-semibold text-[#176B87] underline">Back to invoice</a></div>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{label:"Services",value:String(preview.items.length)},{label:"Subtotal",value:money(preview.subtotal,preview.currency)},{label:"Tax",value:money(preview.taxAmount,preview.currency)},{label:"Total",value:money(preview.total,preview.currency)}].map(metric=><div key={metric.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[9px] uppercase tracking-wide text-slate-400">{metric.label}</p><p className="mt-1 text-sm font-bold text-[#10243A]">{metric.value}</p></div>)}</div>
            <div className="mt-7 overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-left"><thead className="bg-[#10243A] text-white"><tr><th className="px-3 py-2.5 text-[9px] uppercase">Service / resource</th><th className="px-3 py-2.5 text-right text-[9px] uppercase">Qty</th><th className="px-3 py-2.5 text-right text-[9px] uppercase">Rate</th><th className="px-3 py-2.5 text-right text-[9px] uppercase">Calculated</th></tr></thead><tbody className="divide-y divide-slate-100">{preview.items.map((item,index)=><tr key={index}><td className="px-3 py-2.5"><p className="text-[10px] font-semibold text-slate-800">{item.description}</p>{item.billingPeriod&&<p className="mt-1 text-[9px] text-slate-500">{item.billingPeriod}</p>}</td><td className="px-3 py-2.5 text-right text-[10px] text-slate-600">{item.quantity}</td><td className="px-3 py-2.5 text-right text-[10px] text-slate-600">{money(item.unitPrice,preview.currency)}</td><td className="px-3 py-2.5 text-right text-[10px] font-semibold text-slate-800">{money(item.amount??item.quantity*item.unitPrice,preview.currency)}</td></tr>)}</tbody></table></div>
            <div className="invoice-overview-content mt-8 text-[11px] leading-6 text-slate-700" dangerouslySetInnerHTML={{__html:preview.overviewHtml}}/>
            <div className="mt-10 rounded-xl bg-[#EEF5F8] p-4"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#10243A]">Pricing & estimate disclosure</p><p className="mt-2 text-[10px] leading-5 text-slate-600">Third-party infrastructure charges may vary with actual usage, provider plan changes, storage, bandwidth, requests, database resources, backups, taxes and currency conversion. Amounts marked as estimates are not fixed provider quotations. Final pass-through costs should be checked against the relevant provider dashboard or invoice. ADS professional fees are shown separately where applicable.</p></div>
          </section>}
        </article></div>
      </div>}


      {lightboxIndex !== null && preview?.proofImages?.[lightboxIndex] && <div className="no-print fixed inset-0 z-[150] flex items-center justify-center bg-black/95 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label="Project image preview" onClick={()=>setLightboxIndex(null)}>
        <button type="button" aria-label="Close image preview" onClick={()=>setLightboxIndex(null)} className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-3 text-white"><X size={20}/></button>
        {preview.proofImages.length>1&&<button type="button" aria-label="Previous image" onClick={event=>{event.stopPropagation();setLightboxIndex(index=>(index! - 1 + preview.proofImages!.length)%preview.proofImages!.length);}} className="absolute left-3 z-10 rounded-full bg-white/10 p-3 text-white">‹</button>}
        <img src={preview.proofImages[lightboxIndex].url} alt={"Project attachment "+(lightboxIndex+1)} onClick={event=>event.stopPropagation()} className="max-h-[88vh] max-w-full rounded-xl object-contain"/>
        {preview.proofImages.length>1&&<button type="button" aria-label="Next image" onClick={event=>{event.stopPropagation();setLightboxIndex(index=>(index! + 1)%preview.proofImages!.length);}} className="absolute right-3 rounded-full bg-white/10 p-3 text-white">›</button>}
        <p className="absolute bottom-3 text-xs text-white/60">{lightboxIndex+1} / {preview.proofImages.length}</p>
      </div>}
      {paymentFor&&<div className="fixed inset-0 z-[120] grid place-items-center bg-black/75 p-4 backdrop-blur-sm"><form onSubmit={submitPayment} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101419] p-5 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#FFC400]">Payment entry</p><h3 className="mt-1 text-lg font-semibold">{paymentFor.invoiceNumber}</h3><p className="mt-1 text-xs text-white/40">Remaining {money(paymentFor.balanceDue,paymentFor.currency)}</p></div><button type="button" onClick={()=>setPaymentFor(null)} className="rounded-lg p-2 text-white/45 hover:bg-white/10"><X size={17}/></button></div><div className="mt-5 space-y-3"><Field label="Amount received *"><input required type="number" min="0.01" max={paymentFor.balanceDue} step="0.01" className={field} value={paymentForm.amount} onChange={e=>setPaymentForm({...paymentForm,amount:e.target.value})}/></Field><Field label="Payment date"><input type="date" className={field} value={paymentForm.paidAt} onChange={e=>setPaymentForm({...paymentForm,paidAt:e.target.value})}/></Field><Field label="Payment method"><select className={field} value={paymentForm.method} onChange={e=>setPaymentForm({...paymentForm,method:e.target.value})}>{["Bank transfer","UPI","Cash","Card","PayPal","Other"].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Reference / transaction ID"><input className={field} value={paymentForm.reference} onChange={e=>setPaymentForm({...paymentForm,reference:e.target.value})}/></Field></div><div className="mt-5 flex justify-end gap-2"><button type="button" className={buttonSecondary} onClick={()=>setPaymentFor(null)}>Cancel</button><button disabled={busy} className={buttonPrimary}><Check size={14}/> Save payment</button></div></form></div>}
    </main>
  );
}

function MetricCard({label,value,detail,icon:Icon,danger=false}:{label:string;value:string;detail:string;icon:React.ElementType;danger?:boolean}) {
  return <div className="relative overflow-hidden rounded-2xl border border-white/[.09] bg-gradient-to-br from-[#171A1F] to-[#0B0E12] p-5"><div className="flex items-center justify-between text-xs text-white/45"><span>{label}</span><span className={"grid h-9 w-9 place-items-center rounded-xl border "+(danger?"border-rose-500/20 bg-rose-500/10 text-rose-300":"border-[#FFC400]/20 bg-[#FFC400]/[.07] text-[#FFC400]")}><Icon size={17}/></span></div><p className="mt-4 break-words text-2xl font-black tracking-tight text-white sm:text-[1.7rem]">{value}</p><p className="mt-1 text-[10px] text-white/35">{detail}</p></div>;
}
function Field({label:fieldLabel,children}:{label:string;children:React.ReactNode}) { return <label className="block min-w-0"><span className={label}>{fieldLabel}</span>{children}</label>; }
function SectionHeading({number,title,subtitle}:{number:string;title:string;subtitle:string}) { return <div className="flex items-start gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#FFC400]/20 bg-[#FFC400]/[.07] text-[10px] font-black text-[#FFC400]">{number}</span><div><h3 className="text-base font-semibold text-white">{title}</h3><p className="mt-1 text-xs text-white/40">{subtitle}</p></div></div>; }
function TotalRow({label:rowLabel,value}:{label:string;value:string}) { return <div className="flex items-center justify-between text-xs"><span className="text-white/45">{rowLabel}</span><span className="font-semibold tabular-nums text-white/75">{value}</span></div>; }
function PrintTotal({label:rowLabel,value}:{label:string;value:string}) { return <div className="flex items-center justify-between text-xs"><span className="text-slate-500">{rowLabel}</span><span className="font-semibold text-slate-700">{value}</span></div>; }

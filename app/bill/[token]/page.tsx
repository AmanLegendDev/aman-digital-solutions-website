import Image from "next/image";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db/connect";
import Invoice from "@/models/Invoice";

export const dynamic = "force-dynamic";

const money = (value: number, currency: "INR" | "USD") => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value || 0));
const dateLabel = (value?: Date | string) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default async function SharedBillPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  await connectDB();
  const invoice = await Invoice.findOne({ shareToken: token }).select("+shareToken").lean() as any;
  if (!invoice || invoice.status === "cancelled") notFound();

  return <main className="min-h-screen bg-slate-100 px-3 py-6 text-slate-900 sm:px-6 sm:py-10">
    <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl bg-white shadow-xl">
      <header className="flex flex-col justify-between gap-5 border-b-2 border-[#10243A] p-5 sm:flex-row sm:items-start sm:p-9">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white p-1"><Image src="/logo.png" alt="Aman Digital Solutions" width={48} height={48} className="h-full w-full object-contain"/></div>
          <div><p className="text-sm font-black tracking-tight text-[#10243A]">AMAN DIGITAL SOLUTIONS</p><p className="mt-1 text-[10px] uppercase tracking-[.16em] text-slate-500">Web development · Digital solutions</p><p className="mt-1 text-[10px] text-slate-500">Shimla, Himachal Pradesh, India</p></div>
        </div>
        <div className="sm:text-right"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#176B87]">{invoice.kind === "estimate" ? "Estimate" : "Invoice"}</p><h1 className="mt-1 break-words text-xl font-black text-[#10243A] sm:text-2xl">{invoice.invoiceNumber}</h1><p className="mt-2 text-xs text-slate-500">Issued {dateLabel(invoice.issueDate)}</p><p className="text-xs text-slate-500">Due {dateLabel(invoice.dueDate)}</p></div>
      </header>
      <div className="p-5 sm:p-9">
        <div className="grid gap-5 sm:grid-cols-2">
          <section><p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Billed to</p><h2 className="mt-2 font-bold text-[#10243A]">{invoice.clientName}</h2>{invoice.companyName&&<p className="text-sm text-slate-600">{invoice.companyName}</p>}{invoice.email&&<p className="mt-1 break-all text-xs text-slate-600">{invoice.email}</p>}{invoice.phone&&<p className="text-xs text-slate-600">{invoice.phone}</p>}{invoice.address&&<p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-600">{invoice.address}</p>}</section>
          <section className="sm:text-right"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Project / service</p><h2 className="mt-2 font-bold text-[#10243A]">{invoice.projectName || "Professional services"}</h2>{invoice.projectUrl&&<a href={invoice.projectUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all text-xs text-[#176B87] underline">{invoice.projectUrl}</a>}{(invoice.billingPeriodStart||invoice.billingPeriodEnd)&&<p className="mt-2 text-xs text-slate-500">Billing period: {dateLabel(invoice.billingPeriodStart)} – {dateLabel(invoice.billingPeriodEnd)}</p>}</section>
        </div>
        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[540px] text-left"><thead className="bg-[#10243A] text-white"><tr><th className="px-3 py-3 text-[10px]">Description</th><th className="px-3 py-3 text-right text-[10px]">Qty</th><th className="px-3 py-3 text-right text-[10px]">Rate</th><th className="px-3 py-3 text-right text-[10px]">Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{invoice.items.map((item: any,index: number)=><tr key={index}><td className="px-3 py-3 text-xs"><p className="font-semibold text-slate-800">{item.description}</p>{item.billingPeriod&&<p className="mt-1 text-[10px] text-slate-500">{item.billingPeriod}</p>}</td><td className="px-3 py-3 text-right text-xs">{item.quantity}</td><td className="px-3 py-3 text-right text-xs">{money(item.unitPrice,invoice.currency)}</td><td className="px-3 py-3 text-right text-xs font-semibold">{money(item.amount ?? item.quantity*item.unitPrice,invoice.currency)}</td></tr>)}</tbody></table></div>
        <div className="ml-auto mt-6 max-w-sm space-y-2"><div className="flex justify-between text-xs text-slate-500"><span>Subtotal</span><span>{money(invoice.subtotal,invoice.currency)}</span></div>{invoice.discount>0&&<div className="flex justify-between text-xs text-slate-500"><span>Discount</span><span>− {money(invoice.discount,invoice.currency)}</span></div>}{invoice.taxRate>0&&<div className="flex justify-between text-xs text-slate-500"><span>{invoice.taxLabel} ({invoice.taxRate}%)</span><span>{money(invoice.taxAmount,invoice.currency)}</span></div>}<div className="flex justify-between border-t border-slate-200 pt-3 text-sm font-bold"><span>Total</span><span>{money(invoice.total,invoice.currency)}</span></div>{invoice.amountPaid>0&&<div className="flex justify-between text-xs text-slate-500"><span>Amount paid</span><span>{money(invoice.amountPaid,invoice.currency)}</span></div>}<div className="flex justify-between rounded-lg bg-[#EEF5F8] p-3 text-sm font-black text-[#10243A]"><span>Balance due</span><span>{money(invoice.balanceDue,invoice.currency)}</span></div></div>
        {invoice.notesHtml&&<section className="mt-8 border-t border-slate-100 pt-5"><h3 className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Additional notes</h3><div className="prose prose-sm mt-3 max-w-none break-words text-slate-600" dangerouslySetInnerHTML={{__html:invoice.notesHtml}}/></section>}
        {invoice.proofImages?.length>0&&<section className="mt-8"><h3 className="mb-3 text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Project gallery</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{invoice.proofImages.map((image: any,index: number)=><a key={image.publicId||image.url||index} href={image.url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-slate-200"><img src={image.url} alt={"Project attachment "+(index+1)} className="aspect-[4/3] w-full object-cover"/></a>)}</div><p className="mt-2 text-[10px] text-slate-400">Tap an image to open it in full size.</p></section>}
        {invoice.overviewHtml&&<section className="mt-8 border-t border-slate-100 pt-6"><h3 className="text-lg font-black text-[#10243A]">Project overview</h3><div className="prose prose-sm mt-4 max-w-none break-words text-slate-700" dangerouslySetInnerHTML={{__html:invoice.overviewHtml}}/></section>}
        {invoice.terms&&<section className="mt-8 border-t border-slate-100 pt-5"><h3 className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Terms & conditions</h3><p className="mt-2 whitespace-pre-line text-xs leading-6 text-slate-500">{invoice.terms}</p></section>}
      </div>
      <footer className="border-t border-slate-100 bg-slate-50 px-5 py-5 text-center"><p className="text-xs font-semibold text-[#10243A]">Thank you for your business.</p><a href="https://www.amandigitalsolutions.com" className="mt-1 inline-block text-[10px] text-[#176B87]">amandigitalsolutions.com</a></footer>
    </div>
  </main>;
}

"use server";

import { randomBytes } from "node:crypto";

import { getServerSession } from "next-auth";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import BillingProfile from "@/models/BillingProfile";
import Invoice from "@/models/Invoice";
import Counter from "@/models/Counter";
import { sanitizeBlogContent } from "@/lib/security/sanitize-blog-html";

const BILLING_PATH = "/admin/billing";
async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") throw new Error("Unauthorized");
}
function roundMoney(value: number) { return Math.round((value + Number.EPSILON) * 100) / 100; }
function validDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
const defaultProfiles = [
  { name: "Hostinger KVM 2 VPS", slug: "hostinger-kvm-2", provider: "Hostinger", category: "hosting", description: "Regular monthly renewal estimate including the currently displayed tax. Adjust the rate for first-month promotions or the final provider checkout.", defaultAmount: 2476.82, billingCycle: "monthly", variableAmount: false, sortOrder: 1 },
  { name: "Bunny.net Storage & CDN", slug: "bunny-storage-cdn", provider: "Bunny.net", category: "storage", description: "Media storage and CDN delivery. Enter actual usage for each billing period.", defaultAmount: 0, billingCycle: "usage-based", variableAmount: true, sortOrder: 2 },
  { name: "MongoDB Atlas — Mechanic Near You", slug: "mongodb-mechanic-near-you", provider: "MongoDB Atlas", category: "database", description: "Mechanic Near You database. Verify current plan and usage before billing.", defaultAmount: 0, billingCycle: "monthly", variableAmount: true, sortOrder: 3 },
  { name: "MongoDB Atlas — Mobile Car Services", slug: "mongodb-mobile-car-services", provider: "MongoDB Atlas", category: "database", description: "Mobile Car Services database. Verify current plan and usage before billing.", defaultAmount: 0, billingCycle: "monthly", variableAmount: true, sortOrder: 4 },
  { name: "ADS Website Maintenance & Management", slug: "ads-website-maintenance", provider: "Aman Digital Solutions", category: "maintenance", description: "Monthly technical management and routine maintenance for existing websites. New features and major development are excluded.", defaultAmount: 1500, billingCycle: "monthly", variableAmount: false, sortOrder: 5 },
] as const;

async function ensureDefaultProfiles() {
  for (const profile of defaultProfiles) {
    await BillingProfile.updateOne(
      { slug: profile.slug },
      { $setOnInsert: { ...profile, currency: "INR", active: true } },
      { upsert: true },
    );
  }
}
function serialize<T>(value: T): T { return JSON.parse(JSON.stringify(value)); }
function paymentDetails(input: Record<string, any>) {
  const rawQr = typeof input.paymentQrUrl === "string" ? input.paymentQrUrl.trim() : "";
  let paymentQrUrl = "";
  if (rawQr) {
    try { const parsed = new URL(rawQr); if (parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com") paymentQrUrl = parsed.toString(); } catch { /* Ignore invalid QR URLs. */ }
  }
  const paymentUpiId = typeof input.paymentUpiId === "string" ? input.paymentUpiId.trim().slice(0, 120) : "";
  const paymentPhone = typeof input.paymentPhone === "string" ? input.paymentPhone.trim().slice(0, 40) : "";
  return {
    paymentQrUrl,
    paymentQrPublicId: paymentQrUrl && typeof input.paymentQrPublicId === "string" ? input.paymentQrPublicId.trim().slice(0, 255) : "",
    paymentUpiId: /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(paymentUpiId) ? paymentUpiId : "",
    paymentPhone,
  };
}

export async function getBillingCenterData() {
  await assertAdmin();
  await connectDB();
  await ensureDefaultProfiles();
  const [profiles, invoices] = await Promise.all([
    BillingProfile.find({}).sort({ active: -1, sortOrder: 1, name: 1 }).lean(),
    Invoice.find({}).sort({ createdAt: -1 }).lean(),
  ]);
  const now = new Date();
  const normalizedInvoices = invoices.map((invoice: any) => {
    const overdue = invoice.kind === "invoice" && invoice.status !== "paid" && invoice.status !== "cancelled" &&
      invoice.dueDate && new Date(invoice.dueDate) < now && Number(invoice.balanceDue || 0) > 0;
    return { ...invoice, displayStatus: overdue ? "overdue" : invoice.status };
  });
  const active = normalizedInvoices.filter((invoice: any) => invoice.status !== "cancelled");
  const stats = {
    total: invoices.length,
    pending: normalizedInvoices.filter((invoice: any) => invoice.kind === "invoice" && ["pending", "partially-paid"].includes(invoice.displayStatus)).length,
    overdue: normalizedInvoices.filter((invoice: any) => invoice.kind === "invoice" && invoice.displayStatus === "overdue").length,
    paid: invoices.filter((invoice: any) => invoice.kind === "invoice" && invoice.status === "paid").length,
    collected: roundMoney(invoices.filter((invoice: any) => invoice.kind === "invoice" && invoice.currency === "INR").reduce((sum: number, invoice: any) => sum + Number(invoice.amountPaid || 0), 0)),
    outstanding: roundMoney(active.filter((invoice: any) => invoice.kind === "invoice" && invoice.currency === "INR").reduce((sum: number, invoice: any) => sum + Number(invoice.balanceDue || 0), 0)),
  };
  return serialize({ profiles, invoices: normalizedInvoices, stats });
}

export async function createBillingProfile(input: Record<string, unknown>) {
  await assertAdmin(); await connectDB();
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const provider = typeof input.provider === "string" ? input.provider.trim() : "";
  const slug = typeof input.slug === "string" ? input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const category = typeof input.category === "string" ? input.category : "other";
  const billingCycle = typeof input.billingCycle === "string" ? input.billingCycle : "one-time";
  const defaultAmount = Number(input.defaultAmount ?? 0);
  if (!name || name.length > 120 || !provider || provider.length > 120 || !slug || slug.length > 140) return { success: false, error: "Enter a valid profile name, provider and slug." };
  if (!Number.isFinite(defaultAmount) || defaultAmount < 0 || defaultAmount > 100000000) return { success: false, error: "Enter a valid default amount." };
  if (!["hosting", "database", "storage", "maintenance", "development", "marketing", "other"].includes(category)) return { success: false, error: "Choose a valid category." };
  if (!["one-time", "monthly", "yearly", "usage-based"].includes(billingCycle)) return { success: false, error: "Choose a valid billing cycle." };
  try {
    const profile = await BillingProfile.create({
      name, provider, slug, description, category: category as any, billingCycle: billingCycle as any, defaultAmount,
      variableAmount: Boolean(input.variableAmount), currency: input.currency === "USD" ? "USD" : "INR", active: true,
    });
    revalidatePath(BILLING_PATH);
    return { success: true, profile: serialize(profile.toObject()) };
  } catch (error: any) {
    if (error?.code === 11000) return { success: false, error: "A profile with this slug already exists." };
    console.error("BILLING_PROFILE_CREATE_ERROR", error);
    return { success: false, error: "Unable to save this billing profile." };
  }
}

export async function toggleBillingProfile(id: string, active: boolean) {
  await assertAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid profile." };
  await connectDB();
  const result = await BillingProfile.updateOne({ _id: id }, { $set: { active: Boolean(active) } });
  if (!result.matchedCount) return { success: false, error: "Profile not found." };
  revalidatePath(BILLING_PATH);
  return { success: true };
}

export async function createInvoice(input: Record<string, any>) {
  await assertAdmin(); await connectDB();
  const clientName = typeof input.clientName === "string" ? input.clientName.trim() : "";
  const itemsInput = Array.isArray(input.items) ? input.items : [];
  if (!clientName || clientName.length > 120) return { success: false, error: "Client name is required." };
  if (!itemsInput.length || itemsInput.length > 60) return { success: false, error: "Add between 1 and 60 bill items." };

  const items = [];
  for (const raw of itemsInput) {
    const description = typeof raw.description === "string" ? raw.description.trim() : "";
    const quantity = Number(raw.quantity);
    const unitPrice = Number(raw.unitPrice);
    if (!description || description.length > 500 || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000 || !Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 100000000) {
      return { success: false, error: "One or more bill items are invalid." };
    }
    items.push({
      serviceName: typeof raw.serviceName === "string" ? raw.serviceName.trim().slice(0, 160) : "",
      description,
      ...(Types.ObjectId.isValid(String(raw.profileId || "")) ? { profileId: new Types.ObjectId(String(raw.profileId)) } : {}),
      category: typeof raw.category === "string" ? raw.category.slice(0, 80) : "",
      quantity, unitPrice: roundMoney(unitPrice), amount: roundMoney(quantity * unitPrice),
      billingPeriod: typeof raw.billingPeriod === "string" ? raw.billingPeriod.slice(0, 120) : "",
    });
  }
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.amount, 0));
  const discount = roundMoney(Number(input.discount || 0));
  const taxRate = Number(input.taxRate || 0);
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) return { success: false, error: "Check the discount and tax values." };
  const taxable = roundMoney(Math.max(0, subtotal - discount));
  const taxAmount = roundMoney(taxable * taxRate / 100);
  const total = roundMoney(taxable + taxAmount);
  const issueDate = validDate(input.issueDate) || new Date();
  const dueDate = validDate(input.dueDate);
  const sequence = await Counter.findOneAndUpdate(
    { _id: "billing-invoice" }, { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  const prefix = input.kind === "estimate" ? "ADS-EST" : "ADS-INV";
  const invoiceNumber = prefix + "-" + issueDate.getFullYear() + "-" + String(sequence?.sequence ?? 1).padStart(5, "0");
  const notesRaw = typeof input.notesHtml === "string" ? input.notesHtml.slice(0, 12000) : "";
  const notesHtml = notesRaw ? sanitizeBlogContent(notesRaw).html : "";
  const overviewRaw = typeof input.overviewHtml === "string" ? input.overviewHtml.slice(0, 30000) : "";
  const overviewHtml = overviewRaw ? sanitizeBlogContent(overviewRaw).html : "";
  const proofImages = Array.isArray(input.proofImages) ? input.proofImages.slice(0, 8).flatMap((image: any) => {
    if (!image || typeof image.url !== "string") return [];
    try {
      const parsed = new URL(image.url);
      if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return [];
      return [{ url: parsed.toString(), ...(typeof image.publicId === "string" ? { publicId: image.publicId.slice(0, 255) } : {}) }];
    } catch { return []; }
  }) : [];

  try {
    const invoice = await Invoice.create({
      invoiceNumber, kind: input.kind === "estimate" ? "estimate" : "invoice",
      clientName,
      companyName: typeof input.companyName === "string" ? input.companyName.trim().slice(0, 160) : "",
      email: typeof input.email === "string" ? input.email.trim().toLowerCase().slice(0, 180) : "",
      phone: typeof input.phone === "string" ? input.phone.trim().slice(0, 40) : "",
      address: typeof input.address === "string" ? input.address.trim().slice(0, 500) : "",
      projectName: typeof input.projectName === "string" ? input.projectName.trim().slice(0, 180) : "",
      projectUrl: typeof input.projectUrl === "string" ? input.projectUrl.trim().slice(0, 500) : "",
      issueDate, dueDate, billingPeriodStart: validDate(input.billingPeriodStart), billingPeriodEnd: validDate(input.billingPeriodEnd),
      currency: input.currency === "USD" ? "USD" : "INR",
      items, subtotal, discount, taxRate,
      taxLabel: typeof input.taxLabel === "string" && input.taxLabel.trim() ? input.taxLabel.trim().slice(0, 50) : "Tax",
      taxAmount, total, amountPaid: 0, balanceDue: total, status: "pending",
      notesHtml, overviewHtml, proofImages, ...paymentDetails(input),
      terms: typeof input.terms === "string" ? input.terms.trim().slice(0, 3000) : "",
      internalNotes: typeof input.internalNotes === "string" ? input.internalNotes.trim().slice(0, 3000) : "",
      payments: [],
    });
    revalidatePath(BILLING_PATH);
    return { success: true, invoice: serialize(invoice.toObject()) };
  } catch (error) {
    console.error("BILLING_INVOICE_CREATE_ERROR", error);
    return { success: false, error: "Unable to generate this invoice. Please try again." };
  }
}


export async function updateInvoice(id: string, input: Record<string, any>) {
  await assertAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid invoice." };
  await connectDB();
  const invoice = await Invoice.findById(id);
  if (!invoice) return { success: false, error: "Document not found." };
  if (invoice.status === "cancelled") return { success: false, error: "Cancelled documents cannot be edited." };
  const clientName = typeof input.clientName === "string" ? input.clientName.trim() : "";
  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (!clientName || clientName.length > 120 || !rawItems.length || rawItems.length > 60) return { success: false, error: "Enter a client name and 1–60 bill items." };
  const items = [];
  for (const raw of rawItems) {
    const description = typeof raw.description === "string" ? raw.description.trim() : "";
    const quantity = Number(raw.quantity), unitPrice = Number(raw.unitPrice);
    if (!description || description.length > 500 || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000 || !Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 100000000) return { success: false, error: "One or more bill items are invalid." };
    items.push({ serviceName: typeof raw.serviceName === "string" ? raw.serviceName.trim().slice(0,160) : "", description, ...(Types.ObjectId.isValid(String(raw.profileId || "")) ? { profileId: new Types.ObjectId(String(raw.profileId)) } : {}), category: typeof raw.category === "string" ? raw.category.slice(0,80) : "", quantity, unitPrice: roundMoney(unitPrice), amount: roundMoney(quantity * unitPrice), billingPeriod: typeof raw.billingPeriod === "string" ? raw.billingPeriod.slice(0,120) : "" });
  }
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.amount, 0));
  const discount = roundMoney(Number(input.discount || 0)), taxRate = Number(input.taxRate || 0);
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) return { success: false, error: "Check discount and tax values." };
  const taxAmount = roundMoney(Math.max(0, subtotal - discount) * taxRate / 100);
  const total = roundMoney(Math.max(0, subtotal - discount) + taxAmount);
  if (total < Number(invoice.amountPaid || 0)) return { success: false, error: "The revised total cannot be lower than payments already recorded." };
  const proofImages = Array.isArray(input.proofImages) ? input.proofImages.slice(0,8).flatMap((image: any) => {
    if (!image || typeof image.url !== "string") return [];
    try { const parsed = new URL(image.url); if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return []; return [{ url: parsed.toString(), ...(typeof image.publicId === "string" ? { publicId: image.publicId.slice(0,255) } : {}) }]; } catch { return []; }
  }) : [];
  const notesRaw = typeof input.notesHtml === "string" ? input.notesHtml.slice(0,12000) : "";
  const overviewRaw = typeof input.overviewHtml === "string" ? input.overviewHtml.slice(0,30000) : "";
  invoice.set({
    clientName, companyName: typeof input.companyName === "string" ? input.companyName.trim().slice(0,160) : "",
    email: typeof input.email === "string" ? input.email.trim().toLowerCase().slice(0,180) : "",
    phone: typeof input.phone === "string" ? input.phone.trim().slice(0,40) : "",
    address: typeof input.address === "string" ? input.address.trim().slice(0,500) : "",
    projectName: typeof input.projectName === "string" ? input.projectName.trim().slice(0,180) : "",
    projectUrl: typeof input.projectUrl === "string" ? input.projectUrl.trim().slice(0,500) : "",
    issueDate: validDate(input.issueDate) || invoice.issueDate, dueDate: validDate(input.dueDate),
    billingPeriodStart: validDate(input.billingPeriodStart), billingPeriodEnd: validDate(input.billingPeriodEnd),
    currency: input.currency === "USD" ? "USD" : "INR", items, subtotal, discount, taxRate,
    taxLabel: typeof input.taxLabel === "string" && input.taxLabel.trim() ? input.taxLabel.trim().slice(0,50) : "Tax",
    taxAmount, total, balanceDue: roundMoney(total - Number(invoice.amountPaid || 0)),
    status: Number(invoice.amountPaid || 0) > 0 ? (total <= Number(invoice.amountPaid) ? "paid" : "partially-paid") : invoice.status,
    notesHtml: notesRaw ? sanitizeBlogContent(notesRaw).html : "",
    overviewHtml: overviewRaw ? sanitizeBlogContent(overviewRaw).html : "",
    proofImages, ...paymentDetails(input), terms: typeof input.terms === "string" ? input.terms.trim().slice(0,3000) : "",
    internalNotes: typeof input.internalNotes === "string" ? input.internalNotes.trim().slice(0,3000) : "",
  });
  try { await invoice.save(); revalidatePath(BILLING_PATH); return { success: true, invoice: serialize(invoice.toObject()) }; }
  catch (error) { console.error("BILLING_INVOICE_UPDATE_ERROR", error); return { success: false, error: "Unable to update this document." }; }
}


export async function createInvoiceShareLink(id: string) {
  await assertAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid document." };
  await connectDB();
  const invoice = await Invoice.findById(id).select("+shareToken");
  if (!invoice || invoice.status === "cancelled") return { success: false, error: "This document cannot be shared." };
  if (!invoice.shareToken) {
    invoice.shareToken = randomBytes(32).toString("hex");
    await invoice.save();
  }
  revalidatePath(BILLING_PATH);
  return { success: true, token: invoice.shareToken };
}

export async function recordInvoicePayment(id: string, input: Record<string, unknown>) {
  await assertAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid invoice." };
  const amount = Number(input.amount);
  const method = typeof input.method === "string" ? input.method.trim() : "";
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000 || !method || method.length > 60) return { success: false, error: "Enter a valid payment amount and method." };
  await connectDB();
  const invoice = await Invoice.findById(id);
  if (!invoice || invoice.status === "cancelled" || invoice.kind === "estimate") return { success: false, error: "This document cannot accept a payment." };
  const balance = roundMoney(Math.max(0, invoice.total - invoice.amountPaid));
  if (amount > balance) return { success: false, error: "Payment cannot be greater than the remaining balance." };
  invoice.payments.push({
    amount: roundMoney(amount), paidAt: validDate(input.paidAt) || new Date(), method,
    reference: typeof input.reference === "string" ? input.reference.trim().slice(0, 160) : "",
    note: typeof input.note === "string" ? input.note.trim().slice(0, 500) : "",
  } as any);
  invoice.amountPaid = roundMoney(invoice.amountPaid + amount);
  invoice.balanceDue = roundMoney(Math.max(0, invoice.total - invoice.amountPaid));
  invoice.status = invoice.balanceDue <= 0 ? "paid" : "partially-paid";
  await invoice.save();
  revalidatePath(BILLING_PATH);
  return { success: true };
}

export async function cancelInvoice(id: string) {
  await assertAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid invoice." };
  await connectDB();
  const invoice = await Invoice.findById(id);
  if (!invoice) return { success: false, error: "Invoice not found." };
  if (invoice.amountPaid > 0) return { success: false, error: "An invoice with recorded payments cannot be cancelled. Issue an adjustment instead." };
  invoice.status = "cancelled";
  await invoice.save();
  revalidatePath(BILLING_PATH);
  return { success: true };
}

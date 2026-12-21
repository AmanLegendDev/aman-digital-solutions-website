import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type InvoiceStatus = "pending" | "partially-paid" | "paid" | "cancelled";
export type InvoiceKind = "invoice" | "estimate";

export interface IInvoiceLineItem {
  serviceName?: string; description: string; profileId?: Types.ObjectId; category?: string;
  quantity: number; unitPrice: number; amount: number; billingPeriod?: string;
}
export interface IInvoicePayment {
  amount: number; paidAt: Date; method: string; reference?: string; note?: string;
}
export interface IInvoice extends Document {
  invoiceNumber: string; shareToken?: string; kind: InvoiceKind; clientName: string; companyName?: string;
  email?: string; phone?: string; address?: string; projectName?: string; projectUrl?: string;
  issueDate: Date; dueDate?: Date; billingPeriodStart?: Date; billingPeriodEnd?: Date;
  currency: "INR" | "USD"; items: IInvoiceLineItem[]; subtotal: number; discount: number;
  taxRate: number; taxLabel: string; taxAmount: number; total: number; amountPaid: number;
  balanceDue: number; status: InvoiceStatus; notesHtml: string; terms: string;
  internalNotes: string; overviewHtml: string; proofImages: { url: string; publicId?: string }[]; payments: IInvoicePayment[];
  paymentQrUrl?: string; paymentQrPublicId?: string; paymentUpiId?: string; paymentPhone?: string;
  createdAt: Date; updatedAt: Date;
}

const LineItemSchema = new Schema<IInvoiceLineItem>({
  serviceName: { type: String, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 500 },
  profileId: { type: Schema.Types.ObjectId, ref: "BillingProfile" },
  category: { type: String, trim: true, maxlength: 80 },
  quantity: { type: Number, required: true, min: 0.01, max: 100000 },
  unitPrice: { type: Number, required: true, min: 0, max: 100000000 },
  amount: { type: Number, required: true, min: 0 },
  billingPeriod: { type: String, trim: true, maxlength: 120 },
}, { _id: false });

const PaymentSchema = new Schema<IInvoicePayment>({
  amount: { type: Number, required: true, min: 0.01 },
  paidAt: { type: Date, required: true },
  method: { type: String, required: true, trim: true, maxlength: 60 },
  reference: { type: String, trim: true, maxlength: 160 },
  note: { type: String, trim: true, maxlength: 500 },
}, { _id: false });

const InvoiceSchema = new Schema<IInvoice>({
  invoiceNumber: { type: String, required: true, unique: true, index: true },
  shareToken: { type: String, unique: true, sparse: true, select: false },
  kind: { type: String, enum: ["invoice", "estimate"], default: "invoice" },
  clientName: { type: String, required: true, trim: true, maxlength: 120 },
  companyName: { type: String, trim: true, maxlength: 160 },
  email: { type: String, trim: true, lowercase: true, maxlength: 180 },
  phone: { type: String, trim: true, maxlength: 40 },
  address: { type: String, trim: true, maxlength: 500 },
  projectName: { type: String, trim: true, maxlength: 180 },
  projectUrl: { type: String, trim: true, maxlength: 500 },
  issueDate: { type: Date, required: true }, dueDate: { type: Date },
  billingPeriodStart: { type: Date }, billingPeriodEnd: { type: Date },
  currency: { type: String, enum: ["INR", "USD"], default: "INR" },
  items: { type: [LineItemSchema], required: true, validate: [(items: IInvoiceLineItem[]) => items.length > 0 && items.length <= 60, "Add between 1 and 60 line items."] },
  subtotal: { type: Number, required: true, min: 0 }, discount: { type: Number, default: 0, min: 0 },
  taxRate: { type: Number, default: 0, min: 0, max: 100 }, taxLabel: { type: String, trim: true, maxlength: 50, default: "Tax" },
  taxAmount: { type: Number, default: 0, min: 0 }, total: { type: Number, required: true, min: 0 },
  amountPaid: { type: Number, default: 0, min: 0 }, balanceDue: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["pending", "partially-paid", "paid", "cancelled"], default: "pending", index: true },
  notesHtml: { type: String, default: "", maxlength: 12000 },
  terms: { type: String, trim: true, maxlength: 3000, default: "" },
  internalNotes: { type: String, trim: true, maxlength: 3000, default: "" },
  overviewHtml: { type: String, default: "", maxlength: 30000 },
  proofImages: { type: [{ url: { type: String, required: true, maxlength: 1500 }, publicId: { type: String, maxlength: 255 } }], default: [], validate: [(images: unknown[]) => images.length <= 8, "A maximum of 8 project images is allowed."] },
  paymentQrUrl: { type: String, trim: true, maxlength: 1500, default: "" },
  paymentQrPublicId: { type: String, trim: true, maxlength: 255, default: "" },
  paymentUpiId: { type: String, trim: true, maxlength: 120, default: "" },
  paymentPhone: { type: String, trim: true, maxlength: 40, default: "" },
  payments: { type: [PaymentSchema], default: [] },
}, { timestamps: true });

InvoiceSchema.index({ createdAt: -1 });
InvoiceSchema.index({ status: 1, dueDate: 1 });
InvoiceSchema.index({ clientName: 1, createdAt: -1 });

const Invoice: Model<IInvoice> =
  mongoose.models.Invoice || mongoose.model<IInvoice>("Invoice", InvoiceSchema);

export default Invoice;

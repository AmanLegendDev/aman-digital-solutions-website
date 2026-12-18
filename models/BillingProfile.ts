import mongoose, { Document, Model, Schema } from "mongoose";

export type BillingCategory = "hosting" | "database" | "storage" | "maintenance" | "development" | "marketing" | "other";
export type BillingCycle = "one-time" | "monthly" | "yearly" | "usage-based";

export interface IBillingProfile extends Document {
  name: string; slug: string; provider: string; category: BillingCategory;
  description: string; defaultAmount: number; currency: "INR" | "USD";
  billingCycle: BillingCycle; variableAmount: boolean; active: boolean;
  sortOrder: number; createdAt: Date; updatedAt: Date;
}

const BillingProfileSchema = new Schema<IBillingProfile>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
  provider: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, enum: ["hosting", "database", "storage", "maintenance", "development", "marketing", "other"], default: "other" },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  defaultAmount: { type: Number, min: 0, default: 0 },
  currency: { type: String, enum: ["INR", "USD"], default: "INR" },
  billingCycle: { type: String, enum: ["one-time", "monthly", "yearly", "usage-based"], default: "one-time" },
  variableAmount: { type: Boolean, default: false },
  active: { type: Boolean, default: true, index: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

BillingProfileSchema.index({ active: 1, sortOrder: 1, name: 1 });

const BillingProfile: Model<IBillingProfile> =
  mongoose.models.BillingProfile || mongoose.model<IBillingProfile>("BillingProfile", BillingProfileSchema);

export default BillingProfile;

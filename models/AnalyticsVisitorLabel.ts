import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAnalyticsVisitorLabel extends Document {
  visitorId: string;
  label: string;
  createdAt: Date;
  updatedAt: Date;
}

const AnalyticsVisitorLabelSchema = new Schema<IAnalyticsVisitorLabel>(
  {
    visitorId: {
      type: String,
      required: true,
      unique: true,
      maxlength: 36,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Keep admin-only aliases no longer than the underlying 180-day event retention.
AnalyticsVisitorLabelSchema.index(
  { updatedAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 180 }
);

const AnalyticsVisitorLabel: Model<IAnalyticsVisitorLabel> =
  mongoose.models.AnalyticsVisitorLabel ||
  mongoose.model<IAnalyticsVisitorLabel>(
    "AnalyticsVisitorLabel",
    AnalyticsVisitorLabelSchema
  );

export default AnalyticsVisitorLabel;

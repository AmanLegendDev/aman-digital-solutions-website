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
      index: true,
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

const AnalyticsVisitorLabel: Model<IAnalyticsVisitorLabel> =
  mongoose.models.AnalyticsVisitorLabel ||
  mongoose.model<IAnalyticsVisitorLabel>(
    "AnalyticsVisitorLabel",
    AnalyticsVisitorLabelSchema
  );

export default AnalyticsVisitorLabel;

import mongoose, { Document, Model, Schema } from "mongoose";

export interface IAnalyticsEvent extends Document {
  eventId?: string;
  visitorId: string;
  sessionId: string;
  eventName: string;
  pagePath: string;
  referrer?: string;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    term?: string;
    content?: string;
  };
  properties?: Record<string, string | number | boolean>;
  createdAt: Date;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    eventId: { type: String, maxlength: 36 },
    visitorId: { type: String, required: true, maxlength: 36, index: true },
    sessionId: { type: String, required: true, maxlength: 36, index: true },
    eventName: { type: String, required: true, maxlength: 64, index: true },
    pagePath: { type: String, required: true, maxlength: 180, index: true },
    referrer: { type: String, maxlength: 240 },
    utm: {
      source: { type: String, maxlength: 100 },
      medium: { type: String, maxlength: 100 },
      campaign: { type: String, maxlength: 100 },
      term: { type: String, maxlength: 100 },
      content: { type: String, maxlength: 100 },
    },
    properties: { type: Schema.Types.Mixed },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// Privacy-first retention: automatically delete event records after 180 days.
AnalyticsEventSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 180 }
);
AnalyticsEventSchema.index({ eventId: 1 }, { unique: true, sparse: true });
AnalyticsEventSchema.index({ createdAt: -1, eventName: 1 });
AnalyticsEventSchema.index({ createdAt: -1, visitorId: 1 });
AnalyticsEventSchema.index({ createdAt: -1, sessionId: 1 });

const AnalyticsEvent: Model<IAnalyticsEvent> =
  mongoose.models.AnalyticsEvent ||
  mongoose.model<IAnalyticsEvent>("AnalyticsEvent", AnalyticsEventSchema);

export default AnalyticsEvent;

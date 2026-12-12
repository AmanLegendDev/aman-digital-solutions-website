import { z } from "zod";

export const analyticsVisitorLabelSchema = z.object({
  visitorId: z.string().uuid(),
  label: z.string()
    .trim()
    .min(2, "Use at least 2 characters.")
    .max(50, "Use 50 characters or fewer.")
    .refine((value) => !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value), "Do not use an email address as a visitor label.")
    .refine((value) => !/(?:https?:\/\/|www\.)/i.test(value), "Links are not allowed in visitor labels.")
    .refine((value) => !/\+?\d[\d\s().-]{7,}/.test(value), "Do not use a phone number as a visitor label."),
}).strict();

export type AnalyticsVisitorLabelInput = z.infer<typeof analyticsVisitorLabelSchema>;

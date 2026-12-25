import { z } from "zod";

export const ANALYTICS_EVENT_NAMES = [
  "page_view",
  "service_view",
  "project_view",
  "blog_view",
  "start_project_click",
  "project_request_submitted",
  "service_card_click",
  "phone_click",
  "whatsapp_click",
  "email_click",
  "ami_open",
  "ami_close",
  "ami_message_sent",
  "ami_action_click",
  "contact_enquiry_submitted",
  "navigation_click",
  "outbound_click",
  "file_download",
  "scroll_depth",
  "page_engagement",
  "offer_impression",
  "offer_preview_open",
  "offer_dismiss",
  "offer_reopen",
  "offer_accept",
] as const;

const safeText = z.string().trim().min(1).max(100);
const propertiesSchema = z.record(
  z.string().max(40),
  z.union([safeText, z.number().finite(), z.boolean()])
).optional();

const utmSchema = z.object({
  source: safeText.optional(),
  medium: safeText.optional(),
  campaign: safeText.optional(),
  term: safeText.optional(),
  content: safeText.optional(),
}).strict().optional();

export const analyticsEventSchema = z.object({
  eventId: z.string().uuid().optional(),
  visitorId: z.string().uuid(),
  sessionId: z.string().uuid(),
  eventName: z.enum(ANALYTICS_EVENT_NAMES),
  pagePath: z.string().trim().min(1).max(180).regex(/^\/(?!\/)[^?#]*$/).refine((value) => !/(?:@|\+?\d[\d\s().-]{7,})/.test(value), "Unsafe page path."),
  referrer: z.string().max(240).optional(),
  utm: utmSchema,
  properties: propertiesSchema,
}).strict();

const allowedProperties: Record<(typeof ANALYTICS_EVENT_NAMES)[number], string[]> = {
  page_view: ["page_title"],
  service_view: ["service_slug"],
  project_view: ["project_slug"],
  blog_view: ["blog_slug"],
  start_project_click: ["click_location"],
  project_request_submitted: ["form_type", "offer_claimed", "offer_requested"],
  service_card_click: ["service_slug"],
  phone_click: ["click_location"],
  whatsapp_click: ["click_location"],
  email_click: ["click_location"],
  ami_open: [],
  ami_close: [],
  ami_message_sent: ["message_length_bucket", "conversation_message_count"],
  ami_action_click: ["action_type", "action_label"],
  contact_enquiry_submitted: ["form_type"],
  navigation_click: ["destination_path"],
  outbound_click: ["outbound_domain"],
  file_download: ["file_extension"],
  scroll_depth: ["percent_scrolled"],
  page_engagement: ["active_seconds"],
  offer_impression: ["offer_slug", "placement"],
  offer_preview_open: ["offer_slug", "placement"],
  offer_dismiss: ["offer_slug", "placement"],
  offer_reopen: ["offer_slug", "placement"],
  offer_accept: ["offer_slug", "placement"],
};

export function hasOnlyAllowedAnalyticsProperties(
  eventName: (typeof ANALYTICS_EVENT_NAMES)[number],
  properties?: Record<string, string | number | boolean>
) {
  if (!properties) return eventName !== "page_engagement" && eventName !== "scroll_depth";
  const allowed = allowedProperties[eventName];
  if (!Object.keys(properties).every((key) => allowed.includes(key))) return false;

  if (eventName === "page_engagement") {
    const seconds = properties.active_seconds;
    return typeof seconds === "number" && Number.isInteger(seconds) && seconds >= 1 && seconds <= 86400;
  }

  if (eventName === "scroll_depth") {
    return [25, 50, 75, 90].includes(Number(properties.percent_scrolled));
  }

  return true;
}

export type AnalyticsEventInput = z.infer<typeof analyticsEventSchema>;

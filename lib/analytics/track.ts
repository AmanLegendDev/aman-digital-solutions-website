import { COOKIE_CONSENT_KEY } from "../cookies/consent";

export const ANALYTICS_EVENTS = [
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
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

type AnalyticsValue = string | number | boolean;
type AnalyticsParams = Record<string, AnalyticsValue | undefined>;

type AnalyticsEvent = {
  event: AnalyticsEventName;
  [key: string]: AnalyticsValue;
};

const ALLOWED_PARAMETERS: Record<AnalyticsEventName, readonly string[]> = {
  page_view: ["page_path", "page_location", "page_title", "page_referrer"],
  service_view: ["service_slug", "page_path"],
  project_view: ["project_slug", "page_path"],
  blog_view: ["blog_slug", "page_path"],
  start_project_click: ["link_text", "click_location", "page_path"],
  project_request_submitted: ["form_type", "page_path", "offer_claimed"],
  service_card_click: ["service_slug", "link_text", "page_path"],
  phone_click: ["click_location", "page_path"],
  whatsapp_click: ["click_location", "page_path"],
  email_click: ["click_location", "page_path"],
  ami_open: ["page_path"],
  ami_close: ["page_path"],
  ami_message_sent: [
    "message_length_bucket",
    "conversation_message_count",
    "page_path",
  ],
  ami_action_click: ["action_type", "action_label", "page_path"],
  contact_enquiry_submitted: ["form_type", "page_path"],
  navigation_click: ["link_text", "destination_path", "page_path"],
  outbound_click: ["outbound_domain", "page_path"],
  file_download: ["file_extension", "page_path"],
  scroll_depth: ["percent_scrolled", "page_path"],
};

/**
 * Build a small, allow-listed dataLayer event.
 *
 * Only non-sensitive dimensions are accepted. In particular, message text,
 * names, email addresses, phone numbers and form field values are never
 * forwarded to analytics.
 */
export function buildAnalyticsEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {},
): AnalyticsEvent {
  const event: AnalyticsEvent = { event: eventName };

  for (const key of ALLOWED_PARAMETERS[eventName]) {
    const value = params[key];

    if (typeof value === "string") {
      const safeValue = value.trim().slice(0, 100);
      if (safeValue) event[key] = safeValue;
      continue;
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      event[key] = value;
      continue;
    }

    if (typeof value === "boolean") {
      event[key] = value;
    }
  }

  return event;
}

/**
 * Push an event to Google Tag Manager only after optional analytics consent.
 * A missing browser environment, rejected consent or unavailable storage is
 * treated as opt-out rather than allowing tracking by default.
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {},
): boolean {
  if (typeof window === "undefined") return false;

  try {
    if (window.localStorage.getItem(COOKIE_CONSENT_KEY) !== "accepted") {
      return false;
    }

    const target = window as Window & {
      dataLayer?: Array<unknown>;
      gtag?: (...args: unknown[]) => void;
      __ADS_ANALYTICS_CONSENT_QUEUED?: boolean;
    };

    target.dataLayer = target.dataLayer || [];

    // Queue consent mode before the first event in case GTM has not loaded yet.
    target.gtag = target.gtag || function gtag() {
      target.dataLayer?.push(arguments);
    };

    if (!target.__ADS_ANALYTICS_CONSENT_QUEUED) {
      target.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      target.gtag("consent", "update", {
        analytics_storage: "granted",
        ad_storage: "granted",
        ad_user_data: "granted",
        ad_personalization: "granted",
      });
      target.__ADS_ANALYTICS_CONSENT_QUEUED = true;
    }

    target.dataLayer.push(buildAnalyticsEvent(eventName, params));

    return true;
  } catch {
    return false;
  }
}

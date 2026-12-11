export const COOKIE_CONSENT_KEY = "ads-cookie-consent";
export const COOKIE_CONSENT_CHANGE_EVENT = "ads:cookie-consent-change";
export const COOKIE_SETTINGS_OPEN_EVENT = "ads:open-cookie-settings";

export type CookieConsent = "accepted" | "rejected";

export function isCookieConsent(
  value: string | null
): value is CookieConsent {
  return value === "accepted" || value === "rejected";
}

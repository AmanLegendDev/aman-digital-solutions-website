export const COOKIE_CONSENT_KEY = "ads-cookie-consent";

export const COOKIE_CONSENT_CHANGE_EVENT =
  "ads:cookie-consent-change";

export const COOKIE_SETTINGS_OPEN_EVENT =
  "ads:open-cookie-settings";

export type CookieConsent = {
  version: 1;
  necessary: true;
  analytics: boolean;
  advertising: boolean;
};

/**
 * Validate the saved consent object.
 * Necessary cookies are always enabled.
 */
export function isCookieConsent(
  value: unknown
): value is CookieConsent {
  if (!value || typeof value !== "object") {
    return false;
  }

  const consent = value as Record<string, unknown>;

  return (
    consent.version === 1 &&
    consent.necessary === true &&
    typeof consent.analytics === "boolean" &&
    typeof consent.advertising === "boolean"
  );
}

/**
 * Safely parse consent from localStorage.
 * Old "accepted"/"rejected" values are intentionally invalidated
 * so visitors can make a fresh, granular choice.
 */
export function parseCookieConsent(
  value: string | null
): CookieConsent | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);

    return isCookieConsent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
import type { IOffer } from "@/models/Offer";

export type OfferLifecycleStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "expired";

export function getOfferLifecycleStatus(
  offer: Pick<
    IOffer,
    "published" | "startDate" | "endDate"
  >,
  now: Date = new Date(),
): OfferLifecycleStatus {
  if (!offer.published) {
    return "draft";
  }

  const currentTime =
    now.getTime();

  const startTime =
    new Date(
      offer.startDate,
    ).getTime();

  const endTime =
    new Date(
      offer.endDate,
    ).getTime();

  if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) return "expired";

  if (currentTime < startTime) {
    return "scheduled";
  }

  if (currentTime >= endTime) {
    return "expired";
  }

  return "active";
}

export function isOfferActive(
  offer: Pick<
    IOffer,
    "published" | "startDate" | "endDate"
  >,
  now: Date = new Date(),
) {
  return (
    getOfferLifecycleStatus(
      offer,
      now,
    ) === "active"
  );
}
/** Preserve the established URL and price while removing outdated delivery wording. */
export function currentOfferTitle(slug: string, title: string) {
  return slug === "get-your-business-online-before-2027" && /before 2027/i.test(title)
    ? "New Year Business Website Offer"
    : title;
}

export function currentOfferCopy(slug: string, text: string) {
  if (slug !== "get-your-business-online-before-2027") return text;
  return text.replace(/Get Your Business Online Before 2027/gi, "New Year Business Website Offer")
    .replace(/before 2027/gi, "this New Year");
}

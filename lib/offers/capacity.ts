// The persisted date values are UTC instants; the admin/visitor-facing time zone is IST.
// End dates are exclusive. A request can be received only while the campaign is active.
export function offerHasCapacity(offer: {
  isClaimLimitEnabled?: boolean;
  claimLimit?: number | null;
  claimedCount?: number;
}): boolean {
  return !offer.isClaimLimitEnabled ||
    (typeof offer.claimLimit === "number" && (offer.claimedCount ?? 0) < offer.claimLimit);
}

export function offerConfirmationFilter(offerId: unknown, now: Date) {
  return {
    _id: offerId,
    published: true,
    startDate: { $lte: now },
    endDate: { $gt: now },
    $or: [
      { isClaimLimitEnabled: { $ne: true } },
      { $expr: { $lt: [{ $ifNull: ["$claimedCount", 0] }, { $ifNull: ["$claimLimit", 0] }] } },
    ],
  };
}

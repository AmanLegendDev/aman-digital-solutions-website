import { connectDB } from "@/lib/db/connect";
import Offer from "@/models/Offer";

export type ActiveOffer = {
  title: string;
  slug: string;
  badge?: string;
  shortDescription: string;
  description: string;
  highlights: string[];
  includedFeatures: string[];
  termsAndConditions?: string;
  offerPrice?: number;
  originalPrice?: number;
  discountLabel?: string;
};

export async function getActiveOffer(): Promise<ActiveOffer | null> {
  await connectDB();
  const now = new Date();

  const offer = await Offer.findOne({
    published: true,
    startDate: { $lte: now },
    endDate: { $gte: now },
    $or: [
      { isClaimLimitEnabled: false },
      { isClaimLimitEnabled: true, $expr: { $lt: ["$claimedCount", "$claimLimit"] } },
    ],
  })
    .sort({ featured: -1, displayOrder: 1, createdAt: -1 })
    .select("title slug badge shortDescription description highlights includedFeatures termsAndConditions offerPrice originalPrice discountLabel")
    .lean();

  if (!offer) return null;

  return {
    title: offer.title,
    slug: offer.slug,
    badge: offer.badge,
    shortDescription: offer.shortDescription,
    description: offer.description,
    highlights: offer.highlights ?? [],
    includedFeatures: offer.includedFeatures ?? [],
    termsAndConditions: offer.termsAndConditions,
    offerPrice: offer.offerPrice,
    originalPrice: offer.originalPrice,
    discountLabel: offer.discountLabel,
  };
}

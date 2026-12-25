import { cache } from "react";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

export const PUBLIC_CONTENT_TAG = "ads-public-cms-v2";

/**
 * Cache only bounded, JSON-safe public DTOs. Never use for leads, invoices,
 * credentials, sessions, offer capacity decisions or personalized records.
 * React cache deduplicates renders; the Next data cache spans requests.
 */
export function cachePublicContent<T>(key: string, read: () => Promise<T>) {
  return cache(unstable_cache(read, [PUBLIC_CONTENT_TAG, key], {
    tags: [PUBLIC_CONTENT_TAG],
    revalidate: 300,
  }));
}

/** Small CMS: one tag avoids stale cross-collection relationships. */
export function invalidatePublicContent() {
  revalidateTag(PUBLIC_CONTENT_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}

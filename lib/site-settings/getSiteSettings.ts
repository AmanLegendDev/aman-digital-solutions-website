import { cache } from "react";
import { unstable_cache } from "next/cache";

import { connectDB } from "@/lib/db/connect";
import SiteSettings from "@/models/SiteSettings";

export const SITE_SETTINGS_TAG = "site-settings";

/*
 * Site settings are read by the root layout, navbar, footer, hero,
 * CTA, cookie banner and structured data on every render. Before this
 * change each of those components made its own MongoDB query.
 *
 * - unstable_cache  : shares one result across requests (5 minutes, or
 *                     until revalidateTag(SITE_SETTINGS_TAG) is called
 *                     when the admin saves settings).
 * - React cache()   : de-duplicates calls inside a single render.
 */
const readSiteSettings = unstable_cache(
  async () => {
    await connectDB();

    const settings = await SiteSettings.findOne()
      .select("-__v")
      .lean();

    if (!settings) {
      return null;
    }

    return JSON.parse(JSON.stringify(settings));
  },
  ["site-settings-v1"],
  {
    revalidate: 300,
    tags: [SITE_SETTINGS_TAG],
  }
);

export const getSiteSettings = cache(async () => {
  return readSiteSettings();
});

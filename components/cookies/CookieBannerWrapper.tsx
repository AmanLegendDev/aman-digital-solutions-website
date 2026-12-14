import { getSiteSettings } from "@/lib/site-settings/getSiteSettings";
import CookieBanner from "./CookieBanner";

export default async function CookieBannerWrapper() {
  const settings = await getSiteSettings();

  return (
    <CookieBanner
      message="We use analytics to understand how visitors use our website and improve it. Your choice lasts for this browser session."
      enabled={settings?.showCookieBanner === true}
    />
  );
}

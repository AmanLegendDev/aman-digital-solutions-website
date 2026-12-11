import { getSiteSettings } from "@/lib/site-settings/getSiteSettings";
import CookieBanner from "./CookieBanner";

export default async function CookieBannerWrapper() {
  const settings = await getSiteSettings();

  const message =
    settings?.cookieMessage?.trim() ||
    "Optional analytics and advertising technologies stay off unless you accept them. You can reject optional cookies and change your choice later.";

  return (
    <CookieBanner
      message={message}
      enabled={settings?.showCookieBanner === true}
    />
  );
}

export type NavigationService = {
  title: string;
  slug: string;
  category: "websites" | "business-systems" | "growth" | "support";
  shortDescription: string;
};

export const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Work", href: "/projects" },
  { label: "Locations", href: "/#locations" },
  { label: "Reviews", href: "/#reviews" },
  { label: "Gallery", href: "/gallery" },
  { label: "Pricing", href: "/pricing" },
  { label: "Offers", href: "/offers" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/faq" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export const NAV_CTA = {
  label: "Let's Talk",
  href: "/start-a-project",
} as const;

export const SERVICE_CATEGORY_META = [
  {
    id: "websites",
    label: "Web experiences",
    eyebrow: "01 / BUILD",
    description: "Fast, polished websites that turn visits into enquiries.",
  },
  {
    id: "business-systems",
    label: "Business systems",
    eyebrow: "02 / AUTOMATE",
    description: "Custom tools that make everyday operations simpler.",
  },
  {
    id: "growth",
    label: "Growth & visibility",
    eyebrow: "03 / GROW",
    description: "Get discovered, earn trust and convert more customers.",
  },
  {
    id: "support",
    label: "Care & support",
    eyebrow: "04 / SUPPORT",
    description: "Keep your digital presence secure, healthy and moving.",
  },
] as const;

export function groupNavigationServices(services: NavigationService[]) {
  return SERVICE_CATEGORY_META.map((category) => ({
    ...category,
    services: services.filter((service) => service.category === category.id),
  })).filter((category) => category.services.length > 0);
}

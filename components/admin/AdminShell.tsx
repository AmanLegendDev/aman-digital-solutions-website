"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import {
  ArrowUpRight, BarChart3, Search, BookOpen, BriefcaseBusiness, CalendarCheck, ChevronRight,
  CircleHelp, GalleryHorizontal, LayoutDashboard, LogOut, MapPin, Menu,
  MessageSquare, MessageSquareQuote, ReceiptText, Settings2, Tags, Wallet, Wrench, X,
} from "lucide-react";

const groups = [
  { label: "Workspace", links: [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/analytics", label: "Visitor analytics", icon: BarChart3 },
    { href: "/admin/search-console", label: "Search Console", icon: Search },
    { href: "/admin/bookings", label: "Project bookings", icon: CalendarCheck },
    { href: "/admin/inquiries", label: "Inquiries", icon: MessageSquare },
  ]},
  { label: "Business", links: [
    { href: "/admin/billing", label: "Billing & Invoices", icon: ReceiptText },
  ]},
  { label: "Website CMS", links: [
    { href: "/admin/services", label: "Services", icon: Wrench },
    { href: "/admin/projects", label: "Projects", icon: BriefcaseBusiness },
    { href: "/admin/blog", label: "Blog", icon: BookOpen },
    { href: "/admin/faq", label: "FAQs", icon: CircleHelp },
    { href: "/admin/gallery", label: "Gallery", icon: GalleryHorizontal },
    { href: "/admin/locations", label: "Locations", icon: MapPin },
    { href: "/admin/offers", label: "Offers", icon: Tags },
    { href: "/admin/pricing", label: "Pricing", icon: Wallet },
    { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
    { href: "/admin/settings", label: "Settings", icon: Settings2 },
  ]},
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isActive = (href: string) => pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href + "/"));

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mobileOpen]);

  const navigation = (
    <div className="flex h-full flex-col bg-[#090B0E]">
      <Link href="/admin/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#FFC400]/35 bg-white p-1 shadow-[0_6px_20px_rgba(255,196,0,.12)]">
          <Image src="/logo.png" alt="Aman Digital Solutions logo" width={44} height={44} className="h-full w-full object-contain" />
        </span>
        <span className="min-w-0 flex-1 text-center">
          <span className="block text-sm font-extrabold tracking-wide text-white">Aman Digital Solutions</span>
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#FFE18A]/75">Admin workspace</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
        {groups.map((group) => (
          <section key={group.label}>
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">{group.label}</p>
            <div className="space-y-1">
              {group.links.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={"group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] transition " +
                      (active
                        ? "border-[#FFC400]/70 bg-[#FFC400] font-bold text-[#17130A] shadow-[0_8px_24px_rgba(255,196,0,.12)]"
                        : "border-transparent text-white/60 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-white")}>
                    <Icon size={16} strokeWidth={1.9} />
                    <span className="flex-1">{item.label}</span>
                    {active && <ChevronRight size={14} />}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </nav>
      <div className="border-t border-white/[0.08] p-4">
        <a href="/" target="_blank" rel="noreferrer" className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs text-white/45 transition hover:bg-white/[0.06] hover:text-white">
          <ArrowUpRight size={15} /> View live website
        </a>
        <button onClick={() => signOut({ callbackUrl: "/login" })} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-white/65 transition hover:bg-red-400/10 hover:text-red-300">
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080A0D] text-white lg:flex">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-[#FFC400]/12 bg-[#090B0E] shadow-[12px_0_40px_rgba(0,0,0,.16)] lg:block">
        {navigation}
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#FFC400]/15 bg-[#090B0E]/95 px-4 backdrop-blur lg:hidden">
        <span className="w-9" />
        <Link href="/admin/dashboard" className="text-center text-sm font-extrabold tracking-wide text-white">Aman Digital Solutions</Link>
        <button type="button" onClick={() => setMobileOpen((value) => !value)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} className="rounded-lg border border-white/10 p-2 transition hover:border-[#FFC400]/40 hover:text-[#FFC400]">
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)}>
          <aside className="h-full w-[min(88vw,320px)] border-r border-[#FFC400]/15 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            {navigation}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1 lg:ml-[264px]">
        <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-6 sm:px-6 lg:px-9 lg:py-9">{children}</div>
      </div>
    </div>
  );
}

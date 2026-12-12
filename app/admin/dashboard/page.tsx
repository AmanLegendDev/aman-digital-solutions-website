import Link from "next/link";
import {
  ArrowUpRight, BookOpen, CalendarCheck, CircleHelp, FolderKanban,
  Image as ImageIcon, MapPin, MessageSquare, MessageSquareQuote, Tags, Wallet, Wrench,
} from "lucide-react";
import { connectDB } from "@/lib/db/connect";
import ProjectRequest from "@/models/ProjectRequest";
import Contact from "@/models/Contact";
import Project from "@/models/Project";
import Service from "@/models/Service";
import Location from "@/models/Location";
import Blog from "@/models/Blog";
import Gallery from "@/models/Gallery";
import FAQ from "@/models/FAQ";
import Offer from "@/models/Offer";
import PricingPlan from "@/models/PricingPlan";
import Testimonial from "@/models/Testimonial";

export const dynamic = "force-dynamic";

function Metric({ label, value, href, icon: Icon, detail }: {
  label: string; value: number; href: string; icon: React.ElementType; detail: string;
}) {
  return (
    <Link href={href} className="group relative flex min-h-[156px] flex-col justify-between overflow-hidden rounded-2xl border border-[#FFC400]/20 bg-gradient-to-br from-[#29230F] via-[#191D21] to-[#11151A] p-5 shadow-[0_10px_28px_rgba(0,0,0,.18)] transition duration-200 hover:-translate-y-1 hover:border-[#FFC400]/45 hover:shadow-[0_14px_34px_rgba(255,196,0,.07)] sm:p-6">
      <div className="absolute -right-3 -top-5 h-28 w-28 rounded-full bg-[#FFC400]/10 blur-3xl transition group-hover:bg-[#FFC400]/15" />
      <div className="relative flex items-center justify-between gap-3 text-xs font-semibold text-[#FFE18A]">
        <span>{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/10 text-[#FFC400]"><Icon size={17} /></span>
      </div>
      <div className="relative mt-4">
        <p className="text-4xl font-black tracking-tight tabular-nums text-[#FFC400] sm:text-[2.65rem]">{value.toLocaleString("en-IN")}</p>
        <p className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white/45">
          <span>{detail}</span><ArrowUpRight size={14} className="shrink-0 transition group-hover:text-[#FFC400]" />
        </p>
      </div>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  await connectDB();
  const [
    bookings, inquiries, projects, services, locations, blogs, gallery,
    faqs, offers, pricing, testimonials, newBookings, newInquiries,
  ] = await Promise.all([
    ProjectRequest.countDocuments({}), Contact.countDocuments({}),
    Project.countDocuments({}), Service.countDocuments({}),
    Location.countDocuments({}), Blog.countDocuments({}),
    Gallery.countDocuments({}), FAQ.countDocuments({}),
    Offer.countDocuments({}), PricingPlan.countDocuments({}),
    Testimonial.countDocuments({}),
    ProjectRequest.countDocuments({ status: "NEW" }),
    Contact.countDocuments({ status: "new" }),
  ]);

  return (
    <main className="space-y-9">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">Aman Digital Solutions / Control centre</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Your studio at a glance.</h1>
          <p className="mt-2 text-sm text-white/50">Business pipeline and website content, in one workspace.</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 self-start rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/60 transition hover:border-[#FFC400]/35 hover:text-[#FFE18A] sm:self-auto">View website <ArrowUpRight size={14} /></a>
      </header>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="text-base font-bold text-white">Business pipeline</h2><p className="mt-1 text-xs text-white/40">Live database totals and incoming opportunities.</p></div>
          <span className="rounded-full border border-[#FFC400]/20 bg-[#FFC400]/[0.06] px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-[#FFE18A]">Live totals</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Project bookings" value={bookings} href="/admin/bookings" icon={CalendarCheck} detail={newBookings + " new requests"} />
          <Metric label="Contact inquiries" value={inquiries} href="/admin/inquiries" icon={MessageSquare} detail={newInquiries + " new messages"} />
          <Metric label="Portfolio projects" value={projects} href="/admin/projects" icon={FolderKanban} detail="Manage case studies" />
          <Metric label="Services" value={services} href="/admin/services" icon={Wrench} detail="Manage offerings" />
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="text-base font-bold text-white">Website content</h2><p className="mt-1 text-xs text-white/40">Every public content collection in your CMS.</p></div>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white/45">CMS inventory</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Blog posts" value={blogs} href="/admin/blog" icon={BookOpen} detail="Articles and SEO" />
          <Metric label="Locations" value={locations} href="/admin/locations" icon={MapPin} detail="Service areas" />
          <Metric label="Gallery items" value={gallery} href="/admin/gallery" icon={ImageIcon} detail="Media library" />
          <Metric label="FAQs" value={faqs} href="/admin/faq" icon={CircleHelp} detail="Questions and answers" />
          <Metric label="Offers" value={offers} href="/admin/offers" icon={Tags} detail="Promotions and campaigns" />
          <Metric label="Pricing plans" value={pricing} href="/admin/pricing" icon={Wallet} detail="Packages and pricing" />
          <Metric label="Testimonials" value={testimonials} href="/admin/testimonials" icon={MessageSquareQuote} detail="Client feedback" />
          <Metric label="Site settings" value={1} href="/admin/settings" icon={Wrench} detail="Business configuration" />
        </div>
      </section>

      <section className="rounded-2xl border border-[#FFC400]/15 bg-gradient-to-br from-[#1B1C1C] to-[#11151A] p-5 sm:p-6">
        <h2 className="font-bold text-white">Quick actions</h2>
        <p className="mt-1 text-xs text-white/45">Jump straight into the work that needs attention.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {[
            ["Review project bookings", "/admin/bookings"],
            ["Open contact inquiries", "/admin/inquiries"],
            ["Add a service", "/admin/services/new"],
            ["Add a project", "/admin/projects/new"],
            ["Add a location", "/admin/locations/new"],
            ["Write a blog post", "/admin/blog/new"],
          ].map(([label, href]) => (
            <Link key={href} href={href} className="rounded-xl border border-white/10 bg-black/15 px-4 py-3 text-xs font-medium text-white/65 transition hover:border-[#FFC400]/35 hover:bg-[#FFC400]/[0.06] hover:text-[#FFE18A]">{label} <span className="ml-1">↗</span></Link>
          ))}
        </div>
      </section>
    </main>
  );
}

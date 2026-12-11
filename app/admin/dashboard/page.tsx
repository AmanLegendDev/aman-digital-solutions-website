import Link from "next/link";
import { ArrowUpRight, CalendarCheck, MessageSquare, FolderKanban, Wrench, MapPin, BookOpen, Image as ImageIcon } from "lucide-react";
import { connectDB } from "@/lib/db/connect";
import ProjectRequest from "@/models/ProjectRequest";
import Contact from "@/models/Contact";
import Project from "@/models/Project";
import Service from "@/models/Service";
import Location from "@/models/Location";
import Blog from "@/models/Blog";
import Gallery from "@/models/Gallery";

export const dynamic = "force-dynamic";

function Metric({ label, value, href, icon: Icon, detail }: { label: string; value: number; href: string; icon: React.ElementType; detail: string }) {
  return <Link href={href} className="group rounded-2xl border border-white/[.08] bg-[#111418] p-5 transition hover:-translate-y-0.5 hover:border-[#FFC400]/30">
    <div className="flex items-center justify-between text-xs text-white/45"><span>{label}</span><Icon size={17}/></div>
    <p className="mt-4 text-3xl font-semibold tabular-nums">{value.toLocaleString("en-IN")}</p>
    <p className="mt-2 flex items-center justify-between text-[11px] text-white/35"><span>{detail}</span><ArrowUpRight size={14} className="transition group-hover:text-[#FFC400]"/></p>
  </Link>;
}

export default async function AdminDashboardPage() {
  await connectDB();
  const [bookings, inquiries, projects, services, locations, blogs, gallery] = await Promise.all([
    ProjectRequest.countDocuments({}), Contact.countDocuments({}), Project.countDocuments({}), Service.countDocuments({}), Location.countDocuments({}), Blog.countDocuments({}), Gallery.countDocuments({})
  ]);
  const [newBookings, newInquiries] = await Promise.all([
    ProjectRequest.countDocuments({ status: "NEW" }), Contact.countDocuments({ status: "new" })
  ]);
  return <main className="space-y-8">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#FFC400]">Aman Digital Solutions / Control centre</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Your studio at a glance.</h1><p className="mt-2 text-sm text-white/45">Business pipeline and website content, in one workspace.</p></div>
      <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 self-start rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/60 hover:text-white sm:self-auto">View website <ArrowUpRight size={14}/></a>
    </header>
    <section><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Business pipeline</h2><span className="text-[10px] uppercase tracking-wider text-white/30">Live database totals</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Project bookings" value={bookings} href="/admin/bookings" icon={CalendarCheck} detail={`${newBookings} new requests`}/>
      <Metric label="Contact inquiries" value={inquiries} href="/admin/inquiries" icon={MessageSquare} detail={`${newInquiries} new messages`}/>
      <Metric label="Portfolio projects" value={projects} href="/admin/projects" icon={FolderKanban} detail="Manage case studies"/>
      <Metric label="Services" value={services} href="/admin/services" icon={Wrench} detail="Manage offerings"/>
    </div></section>
    <section><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Website content</h2><span className="text-[10px] uppercase tracking-wider text-white/30">CMS inventory</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Locations" value={locations} href="/admin/locations" icon={MapPin} detail="Service areas"/>
      <Metric label="Blog posts" value={blogs} href="/admin/blog" icon={BookOpen} detail="Articles and SEO"/>
      <Metric label="Gallery items" value={gallery} href="/admin/gallery" icon={ImageIcon} detail="Media library"/>
      <Metric label="Site settings" value={1} href="/admin/settings" icon={Wrench} detail="Business configuration"/>
    </div></section>
    <section className="rounded-2xl border border-white/[.08] bg-[#111418] p-5 sm:p-6"><h2 className="font-semibold">Quick actions</h2><p className="mt-1 text-xs text-white/40">Jump straight into the work that needs attention.</p><div className="mt-5 flex flex-wrap gap-2">
      {[["Review project bookings","/admin/bookings"],["Open contact inquiries","/admin/inquiries"],["Add a service","/admin/services/new"],["Add a project","/admin/projects/new"],["Add a location","/admin/locations/new"]].map(([label,href])=><Link key={href} href={href} className="rounded-xl border border-white/10 px-4 py-3 text-xs text-white/65 transition hover:border-[#FFC400]/35 hover:text-[#FFC400]">{label} <span className="ml-1">↗</span></Link>)}
    </div></section>
  </main>;
}

"use client";

import { useMemo, useState } from "react";
import { Filter, Search, ArrowUpDown } from "lucide-react";
import ProjectAdminCard, { type AdminProjectData } from "@/components/admin/projects/ProjectAdminCard";

export default function ProjectAdminList({ projects }: { projects: AdminProjectData[] }) {
  const [query,setQuery] = useState("");
  const [status,setStatus] = useState("all");
  const [sort,setSort] = useState("order");
  const filtered = useMemo(() => projects.filter(item => {
    const matches = [item.title,item.slug,item.client,item.industry,item.shortDescription,item.overview,...item.technologies,...item.services.map(service=>service.title)].some(value=>String(value??"").toLowerCase().includes(query.toLowerCase()));
    return matches && (status==="all" || (status==="published" && item.published) || (status==="draft" && !item.published) || (status==="featured" && item.featured));
  }).sort((a,b)=>sort==="az"?a.title.localeCompare(b.title):sort==="recent"?new Date(b.createdAt??0).getTime()-new Date(a.createdAt??0).getTime():a.displayOrder-b.displayOrder),[projects,query,status,sort]);
  return <div className="space-y-5">
    <div className="flex flex-col gap-3 rounded-2xl border border-[#FFC400]/20 bg-[#17191D] p-3 shadow-lg sm:flex-row sm:items-center">
      <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#0E1013] px-3"><Search size={16} className="shrink-0 text-[#FFC400]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects, clients, industries, technologies..." className="h-11 w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"/></label>
      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0E1013] px-3 text-xs text-white/65"><Filter size={14} className="text-[#FFC400]"/><select value={status} onChange={e=>setStatus(e.target.value)} className="h-11 bg-transparent pr-2 text-white outline-none"><option className="bg-[#17191D]" value="all">All projects</option><option className="bg-[#17191D]" value="published">Published</option><option className="bg-[#17191D]" value="draft">Drafts</option><option className="bg-[#17191D]" value="featured">Featured</option></select></label>
      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0E1013] px-3 text-xs text-white/65"><ArrowUpDown size={14} className="text-[#FFC400]"/><select value={sort} onChange={e=>setSort(e.target.value)} className="h-11 bg-transparent pr-2 text-white outline-none"><option className="bg-[#17191D]" value="order">Display order</option><option className="bg-[#17191D]" value="az">Name A–Z</option><option className="bg-[#17191D]" value="recent">Recently added</option></select></label>
      <span className="px-2 text-xs font-semibold tabular-nums text-[#FFE18A]">{filtered.length} / {projects.length}</span>
    </div>
    {filtered.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map(project=><ProjectAdminCard key={project._id} project={project}/>)}</div> : <div className="rounded-2xl border border-dashed border-[#FFC400]/30 bg-[#1A1B1D] px-6 py-16 text-center"><Search className="mx-auto text-[#FFC400]" size={25}/><p className="mt-3 font-semibold text-white">No projects match</p><p className="mt-1 text-sm text-white/50">Try another search or filter.</p></div>}
  </div>;
}

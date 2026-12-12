"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown, BookOpen, Check, CircleHelp, Eye, Filter, GalleryHorizontal,
  MapPin, MessageSquareQuote, Pencil, Plus, Search, Tags, Trash2, Wallet, X,
} from "lucide-react";
import Link from "next/link";
import Editor from "@/components/editor/Editor";
import CloudinaryImageUploader from "@/components/admin/media/CloudinaryImageUploader";
import { deleteAdminContentItem, updateAdminContentItem, type AdminContentType } from "@/actions/admin-content.actions";

type Field = {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "boolean" | "richtext" | "image";
  wide?: boolean;
};
type RecordItem = Record<string, any>;
type ImageValue = { url: string; publicId?: string; alt?: string } | undefined;

const configs: Record<AdminContentType, {
  title: string; singular: string; create: string; titleKey: string; subtitleKey: string; fields: Field[];
}> = {
  blog: {
    title: "Blog posts", singular: "blog post", create: "/admin/blog/new", titleKey: "title", subtitleKey: "excerpt",
    fields: [
      { key: "title", label: "Title" }, { key: "slug", label: "Slug" },
      { key: "excerpt", label: "Excerpt", type: "textarea", wide: true },
      { key: "coverImage", label: "Featured image", type: "image", wide: true },
      { key: "content", label: "Article content", type: "richtext", wide: true },
      { key: "author", label: "Author" }, { key: "category", label: "Category" },
      { key: "displayOrder", label: "Display order", type: "number" },
      { key: "featured", label: "Featured", type: "boolean" }, { key: "published", label: "Published", type: "boolean" },
    ],
  },
  faq: {
    title: "FAQs", singular: "FAQ", create: "/admin/faq/new", titleKey: "question", subtitleKey: "answer",
    fields: [
      { key: "question", label: "Question", wide: true }, { key: "slug", label: "Slug" },
      { key: "answer", label: "Answer", type: "richtext", wide: true }, { key: "image", label: "FAQ image", type: "image", wide: true }, { key: "category", label: "Category" },
      { key: "displayOrder", label: "Display order", type: "number" },
      { key: "featured", label: "Featured", type: "boolean" }, { key: "published", label: "Published", type: "boolean" },
    ],
  },
  gallery: {
    title: "Gallery", singular: "gallery item", create: "/admin/gallery/new", titleKey: "title", subtitleKey: "shortDescription",
    fields: [
      { key: "title", label: "Title" }, { key: "slug", label: "Slug" },
      { key: "shortDescription", label: "Short description", type: "textarea", wide: true },
      { key: "coverImage", label: "Cover image", type: "image", wide: true },
      { key: "description", label: "Description", type: "richtext", wide: true },
      { key: "displayOrder", label: "Display order", type: "number" },
      { key: "featured", label: "Featured", type: "boolean" }, { key: "published", label: "Published", type: "boolean" },
    ],
  },
  locations: {
    title: "Locations", singular: "location", create: "/admin/locations/new", titleKey: "name", subtitleKey: "shortDescription",
    fields: [
      { key: "name", label: "Location name" }, { key: "slug", label: "Slug" },
      { key: "shortDescription", label: "Short description", type: "textarea", wide: true },
      { key: "image", label: "Location image", type: "image", wide: true },
      { key: "description", label: "Location description", type: "richtext", wide: true },
      { key: "city", label: "City" }, { key: "state", label: "State" }, { key: "country", label: "Country" },
      { key: "displayOrder", label: "Display order", type: "number" },
      { key: "featured", label: "Featured", type: "boolean" }, { key: "published", label: "Published", type: "boolean" },
    ],
  },
  offers: {
    title: "Offers", singular: "offer", create: "/admin/offers/new", titleKey: "title", subtitleKey: "shortDescription",
    fields: [
      { key: "title", label: "Title" }, { key: "slug", label: "Slug" },
      { key: "shortDescription", label: "Short description", type: "textarea", wide: true },
      { key: "cardImage", label: "Offer card image", type: "image", wide: true },
      { key: "heroImage", label: "Offer hero image", type: "image", wide: true },
      { key: "description", label: "Offer description", type: "richtext", wide: true },
      { key: "termsAndConditions", label: "Terms and conditions", type: "richtext", wide: true },
      { key: "offerPrice", label: "Offer price", type: "number" }, { key: "discountLabel", label: "Discount label" },
      { key: "displayOrder", label: "Display order", type: "number" },
      { key: "featured", label: "Featured", type: "boolean" }, { key: "published", label: "Published", type: "boolean" },
    ],
  },
  pricing: {
    title: "Pricing plans", singular: "pricing plan", create: "/admin/pricing/new", titleKey: "name", subtitleKey: "shortDescription",
    fields: [
      { key: "name", label: "Plan name" }, { key: "slug", label: "Slug" },
      { key: "shortDescription", label: "Short description", type: "textarea", wide: true },
      { key: "image", label: "Plan image", type: "image", wide: true },
      { key: "price", label: "Price", type: "number" }, { key: "displayOrder", label: "Display order", type: "number" },
      { key: "isFeatured", label: "Featured", type: "boolean" }, { key: "isPublished", label: "Published", type: "boolean" },
    ],
  },
  testimonials: {
    title: "Testimonials", singular: "testimonial", create: "/admin/testimonials/new", titleKey: "name", subtitleKey: "quote",
    fields: [
      { key: "name", label: "Client name" }, { key: "slug", label: "Slug" },
      { key: "image", label: "Client image", type: "image", wide: true },
      { key: "quote", label: "Testimonial", type: "richtext", wide: true },
      { key: "role", label: "Role" }, { key: "company", label: "Company" }, { key: "location", label: "Location" },
      { key: "rating", label: "Rating (1–5)", type: "number" }, { key: "displayOrder", label: "Display order", type: "number" },
      { key: "featured", label: "Featured", type: "boolean" }, { key: "published", label: "Published", type: "boolean" },
    ],
  },
};

const typeIcons = {
  blog: BookOpen, faq: CircleHelp, gallery: GalleryHorizontal, locations: MapPin,
  offers: Tags, pricing: Wallet, testimonials: MessageSquareQuote,
};

const labelize = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
const stripHtml = (value: unknown) => String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const imageUrl = (item: RecordItem) =>
  item.coverImage?.url || item.image?.url || item.cardImage?.url || item.heroImage?.url ||
  item.media?.find((media: RecordItem) => media.type === "image")?.url || "";

function RichContent({ value }: { value: unknown }) {
  const html = typeof value === "string" ? value : "";
  if (!html.trim()) return <p className="text-sm text-white/35">No content added.</p>;
  return <div className="admin-rich-content text-sm leading-7 text-white/80" dangerouslySetInnerHTML={{ __html: html }} />;
}

function ImagePreview({ value, label }: { value: unknown; label: string }) {
  const image = value && typeof value === "object" ? value as RecordItem : null;
  if (!image?.url) return <p className="text-sm text-white/35">No image uploaded.</p>;
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0D0F12]">
      <img src={String(image.url)} alt={String(image.alt || label)} className="max-h-72 w-full object-cover" />
      {image.alt && <p className="border-t border-white/10 px-3 py-2 text-xs text-white/45">{image.alt}</p>}
    </div>
  );
}

export default function ContentManager({ type, records }: { type: AdminContentType; records: RecordItem[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [sort, setSort] = useState("recent");
  const [editing, setEditing] = useState<string | null>(null);
  const [viewing, setViewing] = useState<RecordItem | null>(null);
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [busy, startTransition] = useTransition();
  const config = configs[type];
  const publishedKey = type === "pricing" ? "isPublished" : "published";
  const featuredKey = type === "pricing" ? "isFeatured" : "featured";
  const filtered = useMemo(() => {
    const result = records.filter((item) => {
      const searchable = [
        item[config.titleKey], item[config.subtitleKey], item.slug, item.category,
        item.city, item.company, item.author, item.location,
      ].some((value) => stripHtml(value).toLowerCase().includes(query.toLowerCase()));
      const isPublished = Boolean(item[publishedKey]);
      const isFeatured = Boolean(item[featuredKey]);
      return searchable && (visibility === "all" ||
        (visibility === "published" && isPublished) ||
        (visibility === "draft" && !isPublished) ||
        (visibility === "featured" && isFeatured));
    });
    return result.sort((a, b) => sort === "az"
      ? String(a[config.titleKey] ?? "").localeCompare(String(b[config.titleKey] ?? ""))
      : sort === "order"
        ? Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0)
        : new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
  }, [records, query, visibility, sort, config, publishedKey, featuredKey]);

  function begin(item: RecordItem) {
    const values: Record<string, any> = {};
    for (const field of config.fields) {
      const current = item[field.key];
      values[field.key] = field.type === "image"
        ? (current ? { url: current.url, publicId: current.publicId, alt: current.alt } : undefined)
        : current ?? (field.type === "boolean" ? false : field.type === "number" ? 0 : "");
    }
    setDraft(values);
    setEditing(String(item._id));
  }

  function save(id: string) {
    startTransition(async () => {
      const payload = { ...draft };
      for (const field of config.fields) {
        if (field.type === "image" && payload[field.key] === undefined) payload[field.key] = null;
      }
      const result = await updateAdminContentItem(type, id, payload);
      if (!result.success) { window.alert(result.error); return; }
      setEditing(null);
      router.refresh();
    });
  }

  function remove(item: RecordItem) {
    if (!window.confirm("Permanently delete this " + config.singular + "?\n\n" + item[config.titleKey])) return;
    startTransition(async () => {
      const result = await deleteAdminContentItem(type, String(item._id));
      if (!result.success) { window.alert(result.error); return; }
      setViewing(null);
      router.refresh();
    });
  }

  const modalItem = records.find((item) => String(item._id) === editing);
  const publishedCount = records.filter((item) => item[publishedKey]).length;
  const featuredCount = records.filter((item) => item[featuredKey]).length;
  const Icon = typeIcons[type];

  return (
    <main className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[#FFC400]">ADS / CONTENT STUDIO</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">{config.title}</h1>
          <p className="mt-2 text-sm text-white/55">Manage, preview and publish your live website content.</p>
        </div>
        <Link href={config.create} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-5 py-3 text-xs font-extrabold text-[#17130A] shadow-[0_8px_28px_rgba(255,196,0,.18)] transition hover:-translate-y-0.5 hover:bg-[#FFDA54]">
          <Plus size={16} /> Add {config.singular}
        </Link>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total records", value: records.length, detail: "All saved content" },
          { label: "Published", value: publishedCount, detail: "Visible on website" },
          { label: "Featured", value: featuredCount, detail: "Highlighted content" },
        ].map((stat) => (
          <div key={stat.label} className="relative min-h-[132px] overflow-hidden rounded-2xl border border-[#FFC400]/20 bg-gradient-to-br from-[#29230F] via-[#1B1D20] to-[#14171B] p-5 shadow-[0_8px_28px_rgba(0,0,0,.16)]">
            <div className="absolute -right-2 -top-4 h-24 w-24 rounded-full bg-[#FFC400]/10 blur-2xl" />
            <p className="text-xs font-semibold text-[#FFE18A]">{stat.label}</p>
            <p className="mt-2 text-4xl font-black tabular-nums tracking-tight text-[#FFC400]">{stat.value.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-[11px] text-white/45">{stat.detail}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-[#FFC400]/20 bg-[#17191D] p-3 shadow-lg sm:flex-row sm:items-center">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#0D0F12] px-3">
          <Search size={16} className="shrink-0 text-[#FFC400]" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={"Search " + config.title.toLowerCase() + "..."} className="h-11 w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35" />
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D0F12] px-3 text-xs text-white/65">
          <Filter size={14} className="text-[#FFC400]" />
          <select value={visibility} onChange={(event) => setVisibility(event.target.value)} className="h-11 bg-transparent pr-2 text-white outline-none">
            <option className="bg-[#17191D]" value="all">All content</option>
            <option className="bg-[#17191D]" value="published">Published</option>
            <option className="bg-[#17191D]" value="draft">Drafts</option>
            <option className="bg-[#17191D]" value="featured">Featured</option>
          </select>
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D0F12] px-3 text-xs text-white/65">
          <ArrowUpDown size={14} className="text-[#FFC400]" />
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-11 bg-transparent pr-2 text-white outline-none">
            <option className="bg-[#17191D]" value="recent">Recently added</option>
            <option className="bg-[#17191D]" value="az">Name A–Z</option>
            <option className="bg-[#17191D]" value="order">Display order</option>
          </select>
        </label>
        <span className="px-2 text-xs font-semibold tabular-nums text-[#FFE18A]">{filtered.length} / {records.length}</span>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#FFC400]/30 bg-[#1A1B1D] px-6 py-16 text-center">
          <Search className="mx-auto text-[#FFC400]" size={25} />
          <p className="mt-3 font-semibold text-white">No matching records</p>
          <p className="mt-1 text-sm text-white/50">Try another search or filter.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const cover = imageUrl(item);
            return (
              <article key={String(item._id)} className="group overflow-hidden rounded-2xl border border-[#FFC400]/20 bg-gradient-to-br from-[#211F18] via-[#191B1F] to-[#14171B] shadow-[0_10px_30px_rgba(0,0,0,.18)] transition duration-200 hover:-translate-y-0.5 hover:border-[#FFC400]/45 hover:shadow-[0_14px_34px_rgba(255,196,0,.07)]">
                <div className="relative aspect-[16/9] overflow-hidden border-b border-white/10 bg-[#101317]">
                  {cover ? (
                    <img src={cover} alt={String(item.coverImage?.alt || item.image?.alt || item.cardImage?.alt || item.title || item.name || item.question || config.singular)} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_70%_25%,rgba(255,196,0,.16),transparent_42%),linear-gradient(135deg,#29230F,#171B20_65%,#111418)]">
                      <div className="grid h-16 w-16 place-items-center rounded-2xl border border-[#FFC400]/25 bg-black/20 text-[#FFC400] shadow-xl"><Icon size={28} strokeWidth={1.5} /></div>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute bottom-3 left-4 flex flex-wrap gap-2">
                    <span className={"rounded-full border px-2.5 py-1 text-[10px] font-bold " + (item[publishedKey] ? "border-emerald-300/25 bg-emerald-300/15 text-emerald-100" : "border-white/20 bg-black/45 text-white/70")}>{item[publishedKey] ? "Published" : "Draft"}</span>
                    {item[featuredKey] && <span className="rounded-full border border-[#FFC400]/35 bg-[#FFC400]/20 px-2.5 py-1 text-[10px] font-bold text-[#FFE18A]">★ Featured</span>}
                  </div>
                </div>
                <div className="p-5">
                  <div className="min-h-[88px]">
                    <h2 className="line-clamp-2 text-base font-bold leading-6 text-white">{item[config.titleKey] || "Untitled"}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-white/60">{stripHtml(item[config.subtitleKey]) || "No summary added yet."}</p>
                    <p className="mt-3 truncate text-[10px] text-[#FFE18A]/65">{item.slug ? "/" + item.slug : "No slug"} <span className="px-1 text-white/20">·</span> Order {item.displayOrder ?? 0}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <span className="text-[10px] text-white/40">{item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Date unavailable"}</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setViewing(item)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#FFC400]/30 bg-[#FFC400]/10 px-3 text-xs font-semibold text-[#FFE18A] transition hover:bg-[#FFC400]/20"><Eye size={14} /> View</button>
                      <button type="button" onClick={() => begin(item)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FFC400] px-3 text-xs font-extrabold text-[#17130A] transition hover:bg-[#FFDA54]"><Pencil size={13} /> Edit</button>
                      <button type="button" disabled={busy} onClick={() => remove(item)} aria-label={"Delete " + config.singular} className="grid h-9 w-9 place-items-center rounded-lg border border-red-300/25 text-red-200 transition hover:bg-red-400/10 disabled:opacity-50"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewing(null); }}>
          <section role="dialog" aria-modal="true" aria-label={config.singular + " details"} className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-[#FFC400]/30 bg-[#17191D] shadow-2xl">
            <header className="flex items-start justify-between border-b border-[#FFC400]/20 bg-gradient-to-r from-[#29230F] to-[#17191D] p-5">
              <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#FFC400]">Full record preview</p><h2 className="mt-1 text-xl font-bold text-white">{viewing[config.titleKey] || config.singular}</h2></div>
              <button type="button" onClick={() => setViewing(null)} aria-label="Close details" className="rounded-lg border border-white/15 p-2 text-white/70 hover:bg-white/10"><X size={17} /></button>
            </header>
            <div className="max-h-[68vh] overflow-y-auto p-5">
              {imageUrl(viewing) && <img src={imageUrl(viewing)} alt={String(viewing.title || viewing.name || viewing.question || config.singular)} className="mb-5 max-h-80 w-full rounded-xl border border-white/10 object-cover" />}
              <div className="grid gap-3 sm:grid-cols-2">
                {config.fields.map((field) => {
                  const value = viewing[field.key];
                  return (
                    <div key={field.key} className={"min-w-0 rounded-xl border border-white/10 bg-[#0E1013] p-4 " + (field.wide ? "sm:col-span-2" : "")}>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFE18A]">{field.label}</p>
                      <div className="mt-2">
                        {field.type === "richtext" ? <RichContent value={value} /> :
                          field.type === "image" ? <ImagePreview value={value} label={field.label} /> :
                          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-white/80">{value === null || value === undefined || value === "" ? "—" : typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <footer className="flex flex-wrap justify-end gap-2 border-t border-white/10 p-4">
              <button type="button" onClick={() => { begin(viewing); setViewing(null); }} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FFC400] px-4 text-xs font-extrabold text-[#17130A]"><Pencil size={14} /> Edit record</button>
              <button type="button" disabled={busy} onClick={() => remove(viewing)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-300/25 px-4 text-xs font-semibold text-red-200 hover:bg-red-400/10 disabled:opacity-50"><Trash2 size={14} /> Delete</button>
            </footer>
          </section>
        </div>
      )}

      {editing && modalItem && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-label={"Edit " + config.singular} className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-[#FFC400]/30 bg-[#17191D] shadow-2xl">
            <header className="flex items-center justify-between border-b border-[#FFC400]/20 bg-gradient-to-r from-[#29230F] to-[#17191D] p-5">
              <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#FFC400]">Content editor</p><h2 className="mt-1 text-lg font-bold text-white">Edit {config.singular}</h2></div>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="rounded-lg border border-white/15 p-2 text-white/70 hover:bg-white/10"><X size={17} /></button>
            </header>
            <div className="max-h-[70vh] overflow-y-auto p-5">
              <div className="grid gap-5 sm:grid-cols-2">
                {config.fields.map((field) => (
                  <div key={field.key} className={"min-w-0 text-xs font-semibold text-[#FFE18A] " + (field.wide ? "sm:col-span-2" : "")}>
                    <label className="mb-2 block">{field.label}</label>
                    {field.type === "boolean" ? (
                      <span className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 text-sm text-white">
                        <input type="checkbox" checked={Boolean(draft[field.key])} onChange={(event) => setDraft((value) => ({ ...value, [field.key]: event.target.checked }))} className="h-4 w-4 accent-[#FFC400]" />
                        {draft[field.key] ? "Enabled" : "Disabled"}
                      </span>
                    ) : field.type === "image" ? (
                      <CloudinaryImageUploader
                        label={field.label}
                        value={draft[field.key] as ImageValue}
                        onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
                      />
                    ) : field.type === "richtext" ? (
                      <Editor value={String(draft[field.key] ?? "")} onChange={(html) => setDraft((value) => ({ ...value, [field.key]: html }))} />
                    ) : field.type === "textarea" ? (
                      <textarea rows={field.key === "excerpt" || field.key === "shortDescription" ? 4 : 6} value={String(draft[field.key] ?? "")} onChange={(event) => setDraft((value) => ({ ...value, [field.key]: event.target.value }))} className="w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 py-3 text-sm font-normal leading-6 text-white outline-none transition focus:border-[#FFC400]/60" />
                    ) : (
                      <input type={field.type === "number" ? "number" : "text"} value={String(draft[field.key] ?? "")} onChange={(event) => setDraft((value) => ({ ...value, [field.key]: field.type === "number" ? (event.target.value === "" ? 0 : Number(event.target.value)) : event.target.value }))} className="h-11 w-full rounded-xl border border-white/10 bg-[#0E1013] px-3 text-sm font-normal text-white outline-none transition focus:border-[#FFC400]/60" />
                    )}
                  </div>
                ))}
              </div>
            </div>
            <footer className="flex justify-end gap-2 border-t border-white/10 p-4">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/70">Cancel</button>
              <button type="button" disabled={busy} onClick={() => save(editing)} className="inline-flex items-center gap-2 rounded-xl bg-[#FFC400] px-5 py-2.5 text-xs font-extrabold text-[#17130A] disabled:opacity-50"><Check size={14} />{busy ? "Saving..." : "Save changes"}</button>
            </footer>
          </section>
        </div>
      )}
      <p className="text-center text-[10px] text-white/35">Media uploads are stored through Cloudinary. Long-form content is edited with the rich-text editor.</p>
    </main>
  );
}

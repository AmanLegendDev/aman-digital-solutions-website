import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getServiceGuides } from "@/lib/content/service-guides";

export default async function RelatedGuidesSection({ slug }: { slug: string }) {
  const guides = await getServiceGuides(slug);
  if (!guides.length) return null;
  return (
    <section aria-labelledby="related-guides-heading" className="border-t border-white/[0.06] bg-[#080808] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <h2 id="related-guides-heading" className="text-3xl font-semibold tracking-tight text-white">Useful guides before you decide</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {guides.map(guide => (
            <Link key={guide.slug} href={`/blog/${guide.slug}`} className="group rounded-2xl border border-white/10 p-5 transition-colors hover:border-[#FFC400]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]">
              <h3 className="flex items-start justify-between gap-3 text-lg font-semibold text-white group-hover:text-[#FFC400]">{guide.title}<ArrowUpRight className="mt-1 shrink-0 text-[#FFC400]" size={17} aria-hidden="true" /></h3>
              <p className="mt-3 line-clamp-3 text-sm leading-6 text-neutral-400">{guide.excerpt}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

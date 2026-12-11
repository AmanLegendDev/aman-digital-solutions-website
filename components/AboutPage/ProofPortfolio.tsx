import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ExternalLink } from "lucide-react";

import { connectDB } from "@/lib/db/connect";
import Project from "@/models/Project";

type PortfolioProject = {
  title: string;
  slug: string;
  client?: string;
  industry?: string;
  description: string;
  featured: boolean;
  image?: {
    url: string;
    alt: string;
  };
  liveUrl?: string;
};

function getSafeExternalUrl(value?: string): string | undefined {
  if (!value?.trim()) {
    return undefined;
  }

  try {
    const url = new URL(value);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return undefined;
    }

    return url.toString();
  } catch {
    return undefined;
  }
}

export default async function ProofPortfolio() {
  await connectDB();

  const projects = await Project.find({
    published: true,
  })
    .select("title slug client industry shortDescription coverImage liveUrl featured")
    .sort({
      featured: -1,
      displayOrder: 1,
      createdAt: -1,
    })
    .limit(3)
    .lean();

  const portfolioProjects: PortfolioProject[] = projects
    .filter((project) => Boolean(project.slug?.trim()))
    .map((project) => ({
      title: project.title,
      slug: project.slug,
      client: project.client?.trim() || undefined,
      industry: project.industry?.trim() || undefined,
      description: project.shortDescription,
      featured: Boolean(project.featured),
      image: project.coverImage?.url?.trim()
        ? {
            url: project.coverImage.url,
            alt: project.coverImage.alt?.trim() || `${project.title} project preview`,
          }
        : undefined,
      liveUrl: project.liveUrl?.trim() || undefined,
    }));

  if (portfolioProjects.length === 0) {
    return null;
  }

  return (
    <section
      className="relative overflow-hidden bg-[#080808] py-20 sm:py-24 lg:py-32"
      aria-labelledby="proof-heading"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-[0.17em] text-[#FFC400]">
              Work in the real world
            </span>

            <h2
              id="proof-heading"
              className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.045em] text-white sm:text-4xl lg:text-5xl"
            >
              Built for businesses.
              <span className="block text-neutral-500">
                Not just for a portfolio.
              </span>
            </h2>

            <p className="mt-6 max-w-2xl text-sm leading-7 text-neutral-500 sm:text-base">
              A selection of published projects currently featured in our
              project catalogue. Each case study reflects the requirements
              and digital experience recorded for that project.
            </p>
          </div>

          <Link
            href="/projects"
            className="group inline-flex shrink-0 items-center gap-2 text-sm font-medium text-neutral-300 transition-colors hover:text-white"
          >
            View all work
            <ArrowUpRight
              size={15}
              aria-hidden="true"
              className="text-[#FFC400] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {portfolioProjects.map((project) => {
            const liveUrl = getSafeExternalUrl(project.liveUrl);

            return (
              <article
                key={project.slug}
                className="group overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025] transition-all duration-300 hover:-translate-y-1 hover:border-white/[0.14]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#111111]">
                  {project.image ? (
                    <Image
                      src={project.image.url}
                      alt={project.image.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(255,196,0,0.08),transparent_55%)]">
                      <span className="text-xs text-neutral-600">
                        Project showcase
                      </span>
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
                  />

                  <span className="absolute left-4 top-4 rounded-full border border-white/[0.1] bg-black/50 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
                    {project.featured ? "Featured project" : "Project"}
                  </span>
                </div>

                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      {project.industry && (
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FFC400]">
                          {project.industry}
                        </p>
                      )}

                      <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-white">
                        {project.title}
                      </h3>

                      {project.client && project.client !== project.title && (
                        <p className="mt-1 text-xs text-neutral-500">
                          {project.client}
                        </p>
                      )}
                    </div>

                    {liveUrl && (
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit ${project.title} website`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] text-neutral-500 transition-all duration-200 hover:border-[#FFC400]/25 hover:text-[#FFC400]"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <p className="mt-4 text-sm leading-6 text-neutral-500">
                    {project.description}
                  </p>

                  <Link
                    href={`/projects/${project.slug}`}
                    className="group/link mt-6 inline-flex items-center gap-2 text-sm font-medium text-neutral-300 transition-colors hover:text-white"
                  >
                    View case study
                    <ArrowUpRight
                      size={14}
                      aria-hidden="true"
                      className="text-[#FFC400] transition-transform duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5"
                    />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

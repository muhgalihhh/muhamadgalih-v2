"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { Images } from "lucide-react";
import AnimatedText from "@/components/animations/AnimatedText";
import ScrollReveal from "@/components/animations/ScrollReveal";
import PageHeader from "@/components/ui/PageHeader";
import TrackTabs from "@/components/works/TrackTabs";
import { isTrack, sortIntoTracks } from "@/lib/tracks";
import ProjectCard from "@/components/works/ProjectCard";
import GalleryDetailModal from "@/components/works/GalleryDetailModal";
import Pagination, { usePaged } from "@/components/ui/Pagination";
import type { ProjectSummary, GalleryItem, ProjectCategoryRow } from "@/types/portfolio";

const staticProjects = [
  {
    id: "s1",
    title: "Full-Stack Web App",
    category: "software",
    description: "End-to-end web application with real-time features, authentication, and a dashboard built with Next.js and Supabase. Includes role-based access control and live notifications.",
    color_class: "bg-violet", text_color_class: "text-cream",
    tech_stack: ["Next.js", "TypeScript", "Supabase", "Tailwind"],
    image_urls: [],
    emoji: "⚡", link: "#", links: [], experience_id: null,
  },
  {
    id: "s2",
    title: "Brand Identity System",
    category: "uiux",
    description: "Complete brand identity for an Indonesian startup: logo, typography, color system, and brand guidelines delivered as a 40-page PDF and Figma library.",
    color_class: "bg-coral", text_color_class: "text-cream",
    tech_stack: ["Figma", "Illustrator"],
    image_urls: [],
    emoji: "🎨", link: "#", links: [], experience_id: null,
  },
  {
    id: "s3",
    title: "Analytics Dashboard",
    category: "uiux",
    description: "Data analytics dashboard with complex chart visualizations, dark mode support, and a fully responsive layout designed for both desktop and mobile use.",
    color_class: "bg-sky", text_color_class: "text-ink",
    tech_stack: ["React", "Recharts", "Figma"],
    image_urls: [],
    emoji: "📊", link: "#", links: [], experience_id: null,
  },
  {
    id: "s4",
    title: "Character Illustration Series",
    category: "illustration",
    description: "Original cartoon character series featuring 12 unique illustrated characters, each with distinct personalities and backstories. Designed for a web comic and merchandise line.",
    color_class: "bg-yellow", text_color_class: "text-ink",
    tech_stack: ["Procreate", "Illustrator", "Photoshop"],
    image_urls: [],
    emoji: "✏️", link: "#", links: [], experience_id: null,
  },
  {
    id: "s5",
    title: "Fintech Mobile App",
    category: "uiux",
    description: "UI/UX design for a fintech mobile app spanning 40+ screens, a full component library, and an interactive prototype built in ProtoPie for investor demos.",
    color_class: "bg-mint", text_color_class: "text-ink",
    tech_stack: ["Figma", "ProtoPie"],
    image_urls: [],
    emoji: "📱", link: "#", links: [], experience_id: null,
  },
  {
    id: "s6",
    title: "REST API Service",
    category: "software",
    description: "Scalable REST API with JWT auth, rate limiting, webhooks, and auto-generated OpenAPI docs. Deployed on Railway with Redis caching for sub-50ms response times.",
    color_class: "bg-pink", text_color_class: "text-ink",
    tech_stack: ["Node.js", "Express", "PostgreSQL", "Redis"],
    image_urls: [],
    emoji: "🔧", link: "#", links: [], experience_id: null,
  },
];

// Rows of 4+2, 3+3 and 2+4 columns
const SPANS = ["md:col-span-4", "md:col-span-2", "md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-4"];

const FALLBACK_CATEGORIES: ProjectCategoryRow[] = [
  { id: "1", slug: "software",     label: "Software",     order_index: 0, show_in_gallery: false, track: "code", created_at: "" },
  { id: "2", slug: "uiux",         label: "UI/UX",        order_index: 1, show_in_gallery: true,  track: "design", created_at: "" },
  { id: "3", slug: "illustration", label: "Illustration", order_index: 2, show_in_gallery: true,  track: "design", created_at: "" },
];

const PER_PAGE = 12;

type ProjectRow = Pick<ProjectSummary, "id" | "title" | "category" | "color_class" | "text_color_class" | "image_urls" | "emoji" | "featured"> & { slug?: string };

export default function WorksContent({ dbProjects, galleryItems = [], categories: categoriesProp }: { dbProjects?: ProjectSummary[]; galleryItems?: GalleryItem[]; categories?: ProjectCategoryRow[] }) {
  const [activeGalleryItem, setActiveGalleryItem] = useState<GalleryItem | null>(null);
  const gallery = usePaged(galleryItems, 12);

  // The choice lives in the address, so coming back from a project finds the same tab and page
  const params = useSearchParams();
  const wanted = params.get("track");
  const track = isTrack(wanted) ? wanted : "all";
  const category = params.get("category");
  const show = (next: { track?: string; category?: string; page?: string }) => {
    const query = new URLSearchParams(Object.entries(next).filter(([, v]) => v && v !== "all" && v !== "1") as [string, string][]);
    window.history.replaceState(null, "", query.size ? `?${query}` : window.location.pathname);
  };

  const categories = categoriesProp?.length ? categoriesProp : FALLBACK_CATEGORIES;
  const categoryLabel = Object.fromEntries(categories.map((c) => [c.slug, c.label]));
  const projects: ProjectRow[] = dbProjects?.length ? dbProjects : staticProjects;
  const { inTrack } = sortIntoTracks(projects, categories);
  const kinds = track === "all" ? [] : categories.filter((c) => c.track === track && projects.some((p) => p.category === c.slug));
  const kind = kinds.some((c) => c.slug === category) ? category : null;
  const filtered = inTrack(track).filter((p) => !kind || p.category === kind);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const page = Math.min(pageCount, Math.max(1, Number(params.get("page")) || 1));

  return (
    <main>
      <PageHeader title="My works" pose="works">
        <p>Full-stack apps, interface and visual design, and data work. The ones I&apos;d show you first are on top.</p>
      </PageHeader>

      <section id="works-list" className="scroll-mt-20 pt-8 md:pt-10 pb-20 md:pb-28">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <TrackTabs
            first={{ icon: "all", label: "All", note: "Everything, best first" }}
            active={track}
            countOf={(t) => inTrack(t).length}
            onChange={(t) => show({ track: t })}
          />

          {kinds.length > 1 && (
            <div role="group" aria-label="Narrow it down" className="flex flex-wrap gap-2 -mt-4 md:-mt-5 mb-10 md:mb-12">
              {[{ slug: null, label: "All kinds" }, ...kinds].map((c) => (
                <button
                  key={c.label}
                  type="button"
                  aria-pressed={kind === c.slug}
                  onClick={() => show({ track, category: c.slug ?? undefined })}
                  className={`font-body font-semibold text-sm px-4 py-2 rounded-full border cursor-pointer transition-colors ${kind === c.slug ? "border-ink text-ink" : "border-ink/15 text-muted hover:text-ink hover:border-ink/40"}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-6 gap-x-8 gap-y-12 md:gap-y-14">
            <AnimatePresence mode="popLayout" initial={false}>
              {filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  label={categoryLabel[project.category] ?? project.category}
                  badge={project.featured ? "Featured" : undefined}
                  className={SPANS[i % SPANS.length]}
                  frame="aspect-video md:aspect-auto md:h-[20rem] lg:h-[23rem]"
                />
              ))}
            </AnimatePresence>
          </div>

          {filtered.length === 0 && <p className="font-body text-muted py-16">No projects here yet.</p>}

          <Pagination page={page} pageCount={pageCount} onChange={(n) => show({ track, category: kind ?? undefined, page: String(n) })} scrollTargetId="works-list" />
        </div>
      </section>

      {/* Hidden entirely until there's something to show */}
      {galleryItems.length > 0 && (
        <section id="gallery" className="scroll-mt-20 pb-20 md:pb-28">
          <div className="max-w-7xl mx-auto px-6 md:px-12">
            <AnimatedText as="h2"
              text="Design gallery"
              className="font-display font-extrabold text-ink text-[clamp(2.25rem,5vw,4rem)] leading-none"
            />
            <p className="font-body text-muted text-base md:text-lg mt-4 mb-10 md:mb-12 max-w-xl">
              A closer look at the design work: more screens, posters and details.
            </p>

            {/* Masonry: every picture keeps its own shape */}
            <div className="columns-2 lg:columns-3 gap-3 md:gap-5">
              {gallery.visible.map((item) => (
                <ScrollReveal key={item.id} variant="scale-in" once className="break-inside-avoid mb-3 md:mb-5">
                  <button
                    type="button"
                    onClick={() => setActiveGalleryItem(item)}
                    className="group relative block w-full min-h-28 rounded-2xl overflow-hidden ring-1 ring-ink/10 bg-ink/5 text-left cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-violet"
                  >
                    <img
                      src={item.image_urls[0]}
                      alt={item.title || "Gallery item"}
                      loading="lazy"
                      decoding="async"
                      className="block w-full h-auto max-h-[36rem] object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {item.image_urls.length > 1 && (
                      <span className="absolute top-3 right-3 flex items-center gap-1 bg-black/55 text-cream font-body text-xs font-semibold px-2 py-1 rounded-full">
                        <Images size={12} /> {item.image_urls.length}
                      </span>
                    )}
                    {item.title && (
                      <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-4 pb-3.5 pt-12 font-display font-bold text-cream text-sm md:text-base leading-tight opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300">
                        {item.title}
                      </span>
                    )}
                  </button>
                </ScrollReveal>
              ))}
            </div>

            <Pagination page={gallery.page} pageCount={gallery.pageCount} onChange={gallery.setPage} scrollTargetId="gallery" />
          </div>
        </section>
      )}

      <GalleryDetailModal item={activeGalleryItem} onClose={() => setActiveGalleryItem(null)} />
    </main>
  );
}

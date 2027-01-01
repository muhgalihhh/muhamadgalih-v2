"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import AnimatedText from "@/components/animations/AnimatedText";
import TrackTabs from "@/components/works/TrackTabs";
import ProjectCard from "@/components/works/ProjectCard";
import { sortIntoTracks, TRACKS, type Track } from "@/lib/tracks";
import type { ProjectSummary, ProjectCategoryRow } from "@/types/portfolio";

const staticProjects = [
  { id: "s1", title: "Full-Stack Web App",    category: "software" as const,      description: "End-to-end web application with real-time features, authentication, and a dashboard built with Next.js and Supabase.", color_class: "bg-violet", text_color_class: "text-cream", tech_stack: ["Next.js", "TypeScript", "Supabase", "Tailwind"], image_urls: [], emoji: "⚡", link: "/works", links: [], order_index: 0, project_date: null, published: true, created_at: "", experience_id: null, slug: "" },
  { id: "s2", title: "Brand Identity",        category: "uiux" as const,          description: "Complete brand identity design for an Indonesian startup.",                                                                color_class: "bg-coral",  text_color_class: "text-cream", tech_stack: ["Figma", "Illustrator"],                          image_urls: [], emoji: "🎨", link: "/works", links: [], order_index: 1, project_date: null, published: true, created_at: "", experience_id: null, slug: "" },
  { id: "s3", title: "Dashboard UI",          category: "uiux" as const,          description: "Data analytics dashboard with complex visualizations and dark mode support.",                                              color_class: "bg-sky",    text_color_class: "text-ink",   tech_stack: ["React", "Recharts", "Figma"],                    image_urls: [], emoji: "📊", link: "/works", links: [], order_index: 2, project_date: null, published: true, created_at: "", experience_id: null, slug: "" },
  { id: "s4", title: "Character Illustration",category: "illustration" as const,  description: "Original cartoon character series featuring 12 unique illustrated characters.",                                           color_class: "bg-yellow", text_color_class: "text-ink",   tech_stack: ["Procreate", "Illustrator", "Photoshop"],         image_urls: [], emoji: "✏️", link: "/works", links: [], order_index: 3, project_date: null, published: true, created_at: "", experience_id: null, slug: "" },
  { id: "s5", title: "Fintech Mobile App",    category: "uiux" as const,          description: "UI/UX design for a fintech mobile app with 40+ screens and an interactive prototype.",                                   color_class: "bg-mint",   text_color_class: "text-ink",   tech_stack: ["Figma", "ProtoPie"],                             image_urls: [], emoji: "📱", link: "/works", links: [], order_index: 4, project_date: null, published: true, created_at: "", experience_id: null, slug: "" },
  { id: "s6", title: "REST API Service",      category: "software" as const,      description: "Scalable REST API with auth, rate limiting, and auto-generated OpenAPI docs.",                                           color_class: "bg-pink",   text_color_class: "text-ink",   tech_stack: ["Node.js", "Express", "PostgreSQL", "Redis"],    image_urls: [], emoji: "🔧", link: "/works", links: [], order_index: 5, project_date: null, published: true, created_at: "", experience_id: null, slug: "" },
];

const FALLBACK_CATEGORIES: ProjectCategoryRow[] = [
  { id: "1", slug: "software",     label: "Software",     order_index: 0, show_in_gallery: false, track: "code", created_at: "" },
  { id: "2", slug: "uiux",         label: "UI/UX",        order_index: 1, show_in_gallery: true,  track: "design", created_at: "" },
  { id: "3", slug: "illustration", label: "Illustration", order_index: 2, show_in_gallery: true,  track: "design", created_at: "" },
];

const HOME_LIMIT = 6;

/** Home is a teaser: the featured work, or the best of one track. The rest lives on /works. */
export default function Works({ dbProjects, categories: categoriesProp }: { dbProjects?: ProjectSummary[]; categories?: ProjectCategoryRow[] }) {
  const [active, setActive] = useState<Track | "all">("all");

  const categories = categoriesProp?.length ? categoriesProp : FALLBACK_CATEGORIES;
  const categoryLabel = Object.fromEntries(categories.map((c) => [c.slug, c.label]));
  const projects: ProjectSummary[] = dbProjects?.length ? dbProjects : staticProjects;
  const { inTrack } = sortIntoTracks(projects, categories);
  const picked = inTrack(active).slice(0, HOME_LIMIT);
  const track = TRACKS.find((t) => t.id === active);

  return (
    <section id="works" className="relative scroll-mt-16 pt-4 pb-8 md:pb-10">
      <div className="max-w-6xl mx-auto w-full px-6 md:px-12">
        <AnimatedText as="h2" text="Selected works" className="font-display font-extrabold text-ink text-[clamp(2.25rem,5vw,4rem)] leading-none mb-8 md:mb-10" />

        <TrackTabs
          first={{ icon: "featured", label: "Featured", note: "The best of all three" }}
          active={active}
          countOf={(t) => (t === "all" ? Math.min(HOME_LIMIT, projects.length) : inTrack(t).length)}
          onChange={setActive}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 md:gap-y-16">
          <AnimatePresence mode="popLayout" initial={false}>
            {picked.map((project) => (
              <ProjectCard key={project.id} project={project} label={categoryLabel[project.category] ?? project.category} />
            ))}
          </AnimatePresence>
        </div>

        <div className="flex justify-center mt-12 md:mt-16">
          <Link
            href={track ? `/works?track=${track.id}` : "/works"}
            className="bg-navy text-cream border border-cream/25 font-body font-semibold px-7 py-3.5 rounded-full hover:opacity-90 active:scale-[0.97] transition"
          >
            {track ? `View all ${inTrack(track.id).length} ${track.label.toLowerCase()} projects` : `View all ${projects.length} works`}
          </Link>
        </div>
      </div>
    </section>
  );
}

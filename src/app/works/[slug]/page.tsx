import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicCategories, getPublicProjectBySlug, getPublicProjects } from "@/lib/data/portfolio";
import ProjectContent from "@/components/works/ProjectContent";
import ProjectCarousel from "@/components/works/ProjectCarousel";
import ProjectCard from "@/components/works/ProjectCard";
import { sortIntoTracks, TRACKS } from "@/lib/tracks";
import ScrollReveal from "@/components/animations/ScrollReveal";
import ProjectHeader from "./ProjectHeader";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);
  if (!project) return { title: "Project not found" };
  const description = project.description.length > 160 ? `${project.description.slice(0, 157)}…` : project.description;
  return {
    title: `${project.title} · Works`,
    description,
    openGraph: {
      title: project.title,
      description,
      images: project.image_urls[0] ? [project.image_urls[0]] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params;
  const [project, categories, projects] = await Promise.all([getPublicProjectBySlug(slug), getPublicCategories(), getPublicProjects()]);
  if (!project) notFound();

  const categoryLabel = categories.find((c) => c.slug === project.category)?.label ?? project.category;

  // The next two of the same track, starting over after the last one
  const { trackOf, inTrack } = sortIntoTracks(projects, categories);
  const track = TRACKS.find((t) => t.id === trackOf(project as (typeof projects)[number]));
  const siblings = inTrack(track?.id ?? "all");
  const at = siblings.findIndex((p) => p.id === project.id);
  const next = [...siblings.slice(at + 1), ...siblings.slice(0, Math.max(0, at))].slice(0, 2);

  return (
    <main className="min-h-screen">
      <ProjectHeader
        project={{ title: project.title, tech_stack: project.tech_stack, links: project.links }}
        categoryLabel={categoryLabel}
        experience={project.experience}
      />

      {project.image_urls.length > 0 && (
        <div className="max-w-5xl mx-auto px-6 md:px-12 pt-6">
          <ScrollReveal variant="scale-in" once>
            <ProjectCarousel images={project.image_urls} title={project.title} />
          </ScrollReveal>
        </div>
      )}

      <article className="max-w-[720px] mx-auto px-6 pt-12 pb-16 md:pb-24">
        <ProjectContent content={project.content} description={project.description} />
      </article>

      {next.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 md:px-12 pb-16 md:pb-24">
          <h2 className="font-display font-extrabold text-ink text-3xl md:text-4xl leading-tight pt-10 md:pt-14 mb-8 border-t border-ink/12">
            More {track ? `${track.label.toLowerCase()} projects` : "work"}
          </h2>
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-10">
            {next.map((p) => <ProjectCard key={p.id} project={p} label={categories.find((c) => c.slug === p.category)?.label ?? p.category} />)}
          </div>
        </section>
      )}
    </main>
  );
}

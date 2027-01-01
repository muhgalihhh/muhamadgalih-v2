/** The three kinds of work this site is about. Project categories point to one of them (project_categories.track). */
export type Track = "code" | "design" | "data";

export const TRACKS: { id: Track; label: string; note: string }[] = [
  { id: "code",   label: "Code",   note: "Full-stack web apps" },
  { id: "design", label: "Design", note: "UI/UX and illustration" },
  { id: "data",   label: "Data",   note: "Machine learning and analysis" },
];

export const isTrack = (value: unknown): value is Track => TRACKS.some((t) => t.id === value);

/** Featured work first, with the tracks taking turns so none of them fills the top; the rest keeps its order. */
export function showcase<T extends { featured?: boolean }>(items: T[], trackOf: (item: T) => Track | undefined): T[] {
  const featured = items.filter((i) => i.featured);
  const queues = TRACKS.map((t) => featured.filter((i) => trackOf(i) === t.id));
  const turns = featured.flatMap((_, n) => queues.flatMap((q) => q.slice(n, n + 1)));
  return [...turns, ...items.filter((i) => !turns.includes(i))];
}

// ponytail: these rows are still filed under "development"; drop the list once they are moved to "data" in the admin
const DATA_TOOLS = ["python", "sql", "power bi", "pandas", "numpy", "microsoft office"];

export function skillTrack(skill: { name: string; category: string }): Track {
  if (skill.category === "data" || (skill.category === "development" && DATA_TOOLS.includes(skill.name.toLowerCase()))) return "data";
  return skill.category === "design" ? "design" : "code";
}

export function sortIntoTracks<T extends { category: string; featured?: boolean }>(projects: T[], categories: { slug: string; track?: Track }[]) {
  const trackBySlug = new Map(categories.map((c) => [c.slug, c.track]));
  const trackOf = (p: T) => trackBySlug.get(p.category);
  const sorted = showcase(projects, trackOf);
  const inTrack = (track: Track | "all") => (track === "all" ? sorted : sorted.filter((p) => trackOf(p) === track));
  return { trackOf, inTrack };
}

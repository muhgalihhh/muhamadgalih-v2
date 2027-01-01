import { ChartScatter, Code2, LayoutGrid, Palette, Star } from "lucide-react";
import { TRACKS, type Track } from "@/lib/tracks";

export const ICONS = { featured: Star, all: LayoutGrid, code: Code2, design: Palette, data: ChartScatter };

type Props = {
  /** the tab before the three tracks */
  first: { icon: "featured" | "all"; label: string; note: string };
  active: Track | "all";
  countOf: (track: Track | "all") => number;
  onChange: (track: Track | "all") => void;
};

/** Code, Design, Data: always all visible, each with what it is and how much is in it */
export default function TrackTabs({ first, active, countOf, onChange }: Props) {
  const tabs = [{ id: "all" as const, ...first }, ...TRACKS.map((t) => ({ ...t, icon: t.id }))];
  return (
    <div role="group" aria-label="Kind of work" className="grid grid-cols-4 gap-2 md:gap-3 mb-10 md:mb-12">
      {tabs.map((t) => {
        const Icon = ICONS[t.icon];
        const on = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-pressed={on}
            className={`flex flex-col lg:flex-row items-center lg:items-center gap-1.5 lg:gap-4 px-1 py-3 lg:px-5 lg:py-4 rounded-2xl text-center lg:text-left cursor-pointer transition-colors focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet ${
              on ? "bg-yellow text-ink" : "bg-ink/5 text-ink hover:bg-ink/10"
            }`}
          >
            <Icon className="w-5 h-5 lg:w-7 lg:h-7 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-display font-bold text-[0.95rem] lg:text-xl leading-tight">
                {t.label} <span className="font-body font-medium text-xs lg:text-sm opacity-65 tabular-nums">{countOf(t.id)}</span>
              </span>
              <span className="hidden lg:block font-body text-sm opacity-75 leading-snug mt-0.5">{t.note}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

"use client";

import AnimatedText from "@/components/animations/AnimatedText";
import ScrollReveal from "@/components/animations/ScrollReveal";
import SkillIcon from "@/components/ui/SkillIcon";
import { skillTrack, TRACKS } from "@/lib/tracks";
import type { Skill } from "@/types/portfolio";

/** The tools, in the same three tracks as the work */
export default function Technologies({ skills = [] }: { skills?: Skill[] }) {
  if (!skills.length) return null;
  return (
    <section id="technologies" className="pt-4 pb-16 md:pb-24">
      <div className="max-w-7xl mx-auto w-full px-6 md:px-12">
        <AnimatedText as="h2" text="Tools and tech" className="font-display font-extrabold text-ink tracking-[-0.03em] text-[clamp(2.25rem,5vw,4rem)] leading-none mb-10 md:mb-14" />
        <div className="grid lg:grid-cols-3 gap-x-14 gap-y-10">
          {TRACKS.map((track) => {
            const tools = skills.filter((s) => skillTrack(s) === track.id);
            return tools.length > 0 && (
              <ScrollReveal key={track.id} once>
                <h3 className="font-display font-bold text-ink text-xl md:text-2xl pb-4 border-b border-ink/12">{track.label}</h3>
                <ul className="flex flex-wrap gap-x-6 gap-y-3.5 mt-5">
                  {tools.map((s, i) => (
                    <li key={s.id} style={{ "--at": i % 6 } as React.CSSProperties} className="pop flex items-center gap-2.5 font-body font-medium text-ink">
                      <span className={`card-surface ${s.color_class} w-8 h-8 rounded-lg flex items-center justify-center shrink-0`}>
                        <SkillIcon icon={s.icon} className="w-4.5 h-4.5" />
                      </span>
                      {s.name}
                    </li>
                  ))}
                </ul>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

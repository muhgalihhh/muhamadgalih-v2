"use client";

import { useRef } from "react";
import { preload } from "react-dom";
import { motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import HeroCharacter from "@/components/hero/HeroCharacter";
import CvDownload from "@/components/ui/CvDownload";
import { CloudBank, Sky } from "@/components/hero/Sky";
import sky from "@/components/hero/Sky.module.css";
import { handleAnchorClick } from "@/lib/smoothScroll";
import type { Profile } from "@/types/portfolio";

const DEFAULT_ROLES = ["Full-Stack Engineering", "UI/UX Design", "Illustration & Art", "Data Science & Analysis"];
const list = new Intl.ListFormat("en", { type: "conjunction" });

export default function Hero({ profile }: { profile?: Profile | null }) {
  const name  = profile?.name ?? "Muhamad Galih";
  const roles = profile?.hero_roles?.length ? profile.hero_roles : DEFAULT_ROLES;

  preload("/hero/galih.glb", { as: "fetch", crossOrigin: "anonymous" });

  // The section is taller than the screen; the scene inside stays put while you scroll through it
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // Reduced motion: the section is one screen tall and the scene stays on its first frame
  const start = useMotionValue(0);
  const progress = useReducedMotion() ? start : scrollYProgress;
  const textY = useTransform(progress, [0, 0.3], ["0svh", "-34svh"]);
  const textOpacity = useTransform(progress, [0.06, 0.2], [1, 0]);
  const textVisibility = useTransform(textOpacity, (o) => (o < 0.02 ? "hidden" : "visible"));

  return (
    <section id="hero" ref={section} className="relative h-svh motion-safe:h-[195svh] md:motion-safe:h-[245svh]">
      <div className={`${sky.time} sticky top-0 h-svh overflow-hidden`}>
        <Sky progress={progress} />
        <HeroCharacter progress={progress} name={name} />
        <CloudBank progress={progress} />

        <motion.div
          style={{ y: textY, opacity: textOpacity, visibility: textVisibility }}
          className="absolute inset-x-0 top-0 flex flex-col items-center px-4 min-[380px]:px-6 pt-[clamp(2.5rem,7svh,4rem)] md:pt-[clamp(5.5rem,12svh,7rem)] text-center text-ink pointer-events-none short:items-start short:text-left short:pl-10 short:pr-[44vw] short:pt-20"
        >
          <h1 className="font-display font-extrabold tracking-[-0.03em] leading-[1] text-balance text-[clamp(2.1rem,min(6vw,8.6svh),5rem)] max-w-[17ch] md:max-w-[24ch]">
            {name} designs it, builds it, and measures it.
          </h1>
          <p className="font-body font-medium text-[0.95rem] md:text-lg leading-relaxed mt-[clamp(.75rem,2svh,1.25rem)] max-w-[56ch] text-pretty">
            {list.format(roles)}.
            {(profile?.availability ?? true) && " Taking on new projects."}
          </p>

          <div className="flex flex-wrap items-center justify-center short:justify-start gap-x-3 min-[380px]:gap-x-6 gap-y-3 mt-[clamp(1rem,2.8svh,1.75rem)] pointer-events-auto">
            <a
              href="#works"
              onClick={(e) => handleAnchorClick(e, "works")}
              className="bg-yellow text-ink font-body font-bold px-6 py-3.5 rounded-full inline-flex items-center gap-2 hover:brightness-105 active:scale-[0.97] transition"
            >
              See my work
              <ArrowDown size={18} strokeWidth={2.5} />
            </a>
            <CvDownload profile={profile} iconSize={17} className="font-body font-bold py-2 inline-flex items-center gap-2 underline-offset-4 hover:underline" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

"use client";

import { Fragment, useRef, useEffect } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useTransform,
  animate,
} from "framer-motion";
import AnimatedText from "@/components/animations/AnimatedText";
import LanyardBadge from "@/components/lanyard/LanyardBadge";
import type { Profile } from "@/types/portfolio";

function buildStats(profile?: Profile | null, projectsCount = 0) {
  return [
    { value: projectsCount,                    suffix: "",  label: "Projects shipped" },
    { value: profile?.years_experience ?? 3,   suffix: "+", label: "Years across code & canvas" },
    { value: profile?.clients_count    ?? 2,   suffix: "+", label: "Clients who came back" },
    { value: profile?.coffee_label     ?? "∞", suffix: "",  label: "Cups of coffee, uncounted" },
  ];
}

function CountUp({ value, suffix }: { value: number | string; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: false, margin: "-80px 0px" });
  const motionVal = useMotionValue(0);
  const rounded = useTransform(motionVal, (v) => Math.round(v));

  useEffect(() => {
    if (typeof value !== "number") return;
    if (isInView) {
      animate(motionVal, value, { duration: 1.4, ease: "easeOut" });
    } else {
      animate(motionVal, 0, { duration: 0 });
    }
  }, [isInView, value, motionVal]);

  return (
    <span ref={ref} className="font-display font-extrabold text-ink text-2xl md:text-[1.75rem] leading-none tabular-nums">
      {typeof value === "string" ? (
        <>{value}{suffix}</>
      ) : (
        <><motion.span>{rounded}</motion.span>{suffix}</>
      )}
    </span>
  );
}

/** The words fill with ink as you scroll, see .inked in globals.css */
function InkedText({ text }: { text: string }) {
  const words = text.split(/\s+/);
  return (
    <p className="inked">
      {words.map((w, i) => <Fragment key={i}><span style={{ "--at": i / words.length } as React.CSSProperties}>{w}</span> </Fragment>)}
    </p>
  );
}

const FALLBACK_BIO_1 = "Fluent in two very different codebases: React components by day, ink and gradients by night. I've spent the last few years shipping full-stack products end to end, then unwinding by drawing the characters that end up as their mascots.";
const FALLBACK_BIO_2 = "Most of my work starts as a sketch, whether it's the interface or the illustration. If it needs building and it needs to look good doing it, that's the kind of project I want.";

// Skills live in the Tools & Tech section right below — not repeated here.
export default function About({ profile, projectsCount = 0 }: { profile?: Profile | null; projectsCount?: number }) {
  const bio = profile?.bio ?? null;
  const stats = buildStats(profile, projectsCount);

  const photo = profile?.avatar_url ?? profile?.illustration_url;
  const drawing = profile?.illustration_url ?? profile?.avatar_url;

  // Pulled up into the empty foot of the hero's last clouds
  return (
    <section id="about" className="relative overflow-x-clip motion-safe:-mt-[16svh] scroll-mt-16 pt-6 md:pt-10 pb-8 md:pb-10">
      <div className="max-w-7xl mx-auto w-full px-6 md:px-12 grid grid-cols-1 lg:grid-cols-[5fr_6fr] gap-x-16 items-center">
        {photo && drawing && (
          <LanyardBadge front={photo} back={drawing} name={profile?.name ?? "Muhamad Galih"} role={profile?.hero_roles?.[0] ?? "Full-Stack Engineering"} />
        )}

        <div className="pt-12 lg:pt-20">
          <AnimatedText as="h2"
            text="About me"
            className="font-display font-extrabold text-ink tracking-[-0.03em] text-[clamp(2.25rem,5vw,4rem)] leading-none"
          />
          <div className="font-body text-lg md:text-xl text-ink leading-relaxed mt-6 max-w-[56ch] space-y-4 text-pretty">
            {(bio ? [bio] : [FALLBACK_BIO_1, FALLBACK_BIO_2]).map((p) => <InkedText key={p.slice(0, 24)} text={p} />)}
          </div>

          <dl className="mt-10 max-w-[34rem]">
            {stats.map((stat) => (
              <div key={stat.label} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-4 py-3.5 border-t border-ink/12">
                <dt className="order-2 font-body text-sm md:text-base text-muted">{stat.label}</dt>
                <dd><CountUp value={stat.value} suffix={stat.suffix} /></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

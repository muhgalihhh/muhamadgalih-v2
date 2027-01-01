"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import SkillIcon from "@/components/ui/SkillIcon";
import type { Project } from "@/types/portfolio";

const MotionLink = motion.create(Link);

type Props = {
  ref?: React.Ref<HTMLAnchorElement>; // AnimatePresence's popLayout measures the card
  project: Pick<Project, "title" | "color_class" | "text_color_class" | "image_urls" | "emoji"> & { slug?: string };
  label: string;
  /** small mark on the picture */
  badge?: string;
  className?: string;
  /** size of the picture */
  frame?: string;
};

/** The work is shown uncovered; words sit underneath. It is a link, so it opens in a new tab like any other. */
export default function ProjectCard({ ref, project, label, badge, className = "", frame = "aspect-video" }: Props) {
  const preview = project.image_urls?.[0];
  return (
    <MotionLink
      ref={ref}
      href={`/works/${project.slug ?? ""}`}
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className={`group block self-start rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-8 focus-visible:outline-violet ${className}`}
    >
      <span className={`card-surface rise relative block rounded-2xl overflow-hidden ring-1 ring-ink/10 ${frame} ${project.color_class}`}>
        {preview ? (
          <img
            src={preview}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className={`absolute inset-0 flex items-center justify-center ${project.text_color_class}`}>
            <SkillIcon icon={project.emoji} className="w-20 h-20" />
          </span>
        )}
        {badge && <span className="absolute left-3 top-3 bg-yellow text-ink font-body font-semibold text-xs px-2.5 py-1 rounded-full">{badge}</span>}
      </span>
      <span className="block font-display font-bold text-ink text-xl md:text-2xl leading-tight mt-5 text-balance group-hover:underline underline-offset-4 decoration-2">
        {project.title}
      </span>
      <span className="block font-body text-muted text-sm md:text-base mt-1.5">{label}</span>
    </MotionLink>
  );
}

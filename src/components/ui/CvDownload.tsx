"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Download, FileText } from "lucide-react";
import Modal from "./Modal";
import { ICONS } from "@/components/works/TrackTabs";
import { cvLink, listCvs } from "@/lib/cvs";
import { TRACKS } from "@/lib/tracks";
import type { Profile } from "@/types/portfolio";

const TILE = { code: "bg-violet text-white", design: "bg-coral text-navy", data: "bg-mint text-navy" };

/** One CV downloads right away, several open a dialog to choose from */
export default function CvDownload({ profile, className, iconSize }: { profile?: Profile | null; className: string; iconSize: number }) {
  const [open, setOpen] = useState(false);
  const cvs = listCvs(profile), name = profile?.name ?? "";
  if (!cvs.length) return null;
  const inside = <><Download size={iconSize} strokeWidth={2.4} aria-hidden="true" /> Download CV</>;
  if (cvs.length === 1) return <a {...cvLink(cvs[0], name)} className={className}>{inside}</a>;

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={`${className} cursor-pointer`}>{inside}</button>
      <AnimatePresence>
        {open && (
          <Modal title="Pick a CV" lead="Each one is about a different kind of work." onClose={() => setOpen(false)}>
            <ul className="divide-y divide-ink/10 -my-1">
              {cvs.map((cv) => {
                const Icon = cv.track ? ICONS[cv.track] : FileText;
                return (
                  <li key={cv.url + cv.label}>
                    <a {...cvLink(cv, name)} className="group flex items-center gap-4 py-4 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet">
                      <span className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center transition-transform group-hover:-rotate-6 ${cv.track ? TILE[cv.track] : "bg-sky text-navy"}`}><Icon size={22} strokeWidth={2} aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display font-bold text-lg md:text-xl leading-tight break-words">{cv.label}</span>
                        {cv.track && <span className="block font-body text-sm text-ink/70 mt-0.5">{TRACKS.find((t) => t.id === cv.track)!.note}</span>}
                      </span>
                      <Download size={20} strokeWidth={2.4} aria-hidden="true" className="shrink-0 mr-1 transition-transform group-hover:translate-y-0.5" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </Modal>
        )}
      </AnimatePresence>
    </>
  );
}

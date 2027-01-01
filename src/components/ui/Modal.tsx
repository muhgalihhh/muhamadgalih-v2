"use client";

import { useLayoutEffect, useRef } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { Cloud, SkyColors, StarField } from "@/components/hero/Sky";
import s from "@/components/hero/Sky.module.css";

export const MAIN_BUTTON = "inline-flex items-center justify-center gap-2 bg-yellow text-ink font-body font-semibold text-sm px-5 py-2.5 rounded-full cursor-pointer hover:-translate-y-0.5 active:translate-y-0 transition-transform disabled:opacity-60";
export const QUIET_BUTTON = "inline-flex items-center justify-center gap-2 cartoon-border text-ink font-body font-semibold text-sm px-5 py-2.5 rounded-full cursor-pointer hover:bg-ink/5 transition-colors";
export const ROUND_BUTTON = "w-10 h-10 rounded-full bg-white text-navy flex items-center justify-center cursor-pointer shadow-[0_2px_10px_rgb(27_31_75/.22)] hover:scale-105 active:scale-95 transition-transform";

/** Dims the page. It is a native dialog: focus stays inside, Escape closes it, and a second one opens on top.
    Render it and everything below inside <AnimatePresence>. */
function Overlay({ label, onClose, className, children }: { label: string; onClose: () => void; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close(); // gives the focus back to the button that opened it
  }, []);

  return (
    <motion.dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`fixed inset-0 m-0 w-full h-full max-w-none max-h-none flex justify-center text-left font-normal backdrop:bg-transparent ${className}`}
    >
      {children}
    </motion.dialog>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return <button type="button" onClick={onClose} aria-label="Close" className={ROUND_BUTTON}><X size={18} /></button>;
}

/** Every dialog on the site: a small piece of the page headers' sky on top, the content below the clouds */
export default function Modal({ title, lead, tile, action, fill, onClose, children }: {
  title: string;
  lead?: React.ReactNode;
  tile?: React.ReactNode;
  /** next to the close button */
  action?: React.ReactNode;
  /** as big as the screen allows, without padding: for documents */
  fill?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Overlay label={title} onClose={onClose} className="bg-navy/60 items-end md:items-center md:p-6">
      <motion.div
        initial={{ y: 72 }}
        animate={{ y: 0 }}
        exit={{ y: 72 }}
        transition={{ type: "spring", stiffness: 340, damping: 32 }}
        className={`relative w-full bg-cream text-ink ring-1 ring-ink/10 rounded-t-[1.75rem] md:rounded-[1.75rem] overflow-hidden flex ${fill ? "h-[92dvh] md:max-w-4xl" : "max-h-[90dvh] md:max-w-2xl"}`}
      >
        <div className="w-full flex flex-col overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,var(--color-ink)_30%,transparent)_transparent]">
          <header className={`${s.time} ${s.header} ${s.strip} relative shrink-0 overflow-hidden`}>
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
              <SkyColors />
              <StarField />
              <div className={s.bank}><Cloud art="low" className="!relative" /></div>
            </div>
            <div className={`${s.stripText} relative flex items-center gap-4 pl-6 md:pl-8 pt-6 md:pt-7 ${action ? "pr-32" : "pr-20"}`}>
              {tile}
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-2xl md:text-[1.75rem] leading-[1.1] text-balance break-words">{title}</h2>
                {lead && <p className="font-body text-sm md:text-base leading-snug mt-1.5">{lead}</p>}
              </div>
            </div>
          </header>
          <div className={fill ? "flex-1 flex" : "px-6 md:px-8 pt-3 pb-7 md:pb-8 flex flex-col gap-5"}>{children}</div>
        </div>
        <div className="absolute top-4 right-4 md:top-5 md:right-5 flex gap-2">
          {action}
          <CloseButton onClose={onClose} />
        </div>
      </motion.div>
    </Overlay>
  );
}

/** One picture, as large as the screen */
export function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  return (
    <Overlay label={alt || "Photo"} onClose={onClose} className="bg-navy/85 items-center p-4 md:p-10 cursor-zoom-out">
      <motion.img
        initial={{ scale: 0.94 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.94 }}
        src={src}
        alt={alt}
        onClick={onClose}
        className="max-w-full max-h-full object-contain rounded-2xl"
      />
      <div className="absolute top-4 right-4 md:top-6 md:right-6"><CloseButton onClose={onClose} /></div>
    </Overlay>
  );
}

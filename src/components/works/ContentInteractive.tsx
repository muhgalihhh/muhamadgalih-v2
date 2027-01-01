"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { Lightbox } from "@/components/ui/Modal";

export function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 font-body text-[11px] font-semibold px-2 py-1 rounded-md bg-ink/10 hover:bg-ink/20 transition-colors"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function ZoomImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={alt ? `Zoom image: ${alt}` : "Zoom image"}
        className={`group block w-full overflow-hidden cursor-zoom-in ${className}`}
      >
        <img src={src} alt={alt} loading="lazy" className="w-full h-auto transition-transform duration-500 group-hover:scale-105" />
      </button>
      <AnimatePresence>
        {open && <Lightbox src={src} alt={alt} onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

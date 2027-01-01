"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ROUND_BUTTON } from "@/components/ui/Modal";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ProjectCarousel({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);

  if (!images.length) {
    return (
      <div className="w-full aspect-video rounded-xl bg-black/10 flex items-center justify-center cartoon-border-sm mb-4">
        <span className="font-body text-sm opacity-40">No screenshots yet</span>
      </div>
    );
  }

  const go = (dir: number) => {
    setDirection(dir);
    setCurrent((prev) => (prev + dir + images.length) % images.length);
  };

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? "60%" : "-60%", opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit:  (d: number) => ({ x: d > 0 ? "-60%" : "60%", opacity: 0 }),
  };

  return (
    <div>
      <div className="relative w-full aspect-video rounded-xl overflow-hidden cartoon-border-sm bg-ink/5">
        <AnimatePresence custom={direction} mode="popLayout">
          <motion.img
            key={current}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            src={images[current]}
            alt={`${title} screenshot ${current + 1}`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous"
              className={`absolute left-3 top-1/2 -translate-y-1/2 z-10 ${ROUND_BUTTON}`}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next"
              className={`absolute right-3 top-1/2 -translate-y-1/2 z-10 ${ROUND_BUTTON}`}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex justify-center mt-2">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => { setDirection(i > current ? 1 : -1); setCurrent(i); }}
              aria-label={`Picture ${i + 1}`}
              aria-current={i === current}
              className="p-1.5 cursor-pointer"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === current ? "bg-ink w-5" : "bg-ink/25 w-1.5"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

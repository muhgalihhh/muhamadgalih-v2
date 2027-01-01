"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { RotateCw } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { hasWebGL } from "@/components/hero/useStage";
import { Cloud } from "@/components/hero/Sky";
import sky from "@/components/hero/Sky.module.css";
import type { Lanyard } from "./lanyard";

type Props = { front: string; back: string; name: string; role: string };

/** Reserves the space for the badge. The canvas itself spans the nearest <section> and a bit more, so the card can swing over the text. */
export default function LanyardBadge({ front, back, name, role }: Props) {
  const slot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const toy = useRef<Lanyard | null>(null);
  const wake = useRef(() => {});
  const [flat, setFlat] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const calm = useReducedMotion() ?? false;
  const dark = useTheme().resolvedTheme === "dark";
  const isDark = useRef(dark);

  useEffect(() => {
    isDark.current = dark;
    toy.current?.setDark(dark);
    wake.current();
  }, [dark]);

  const flip = () => {
    setFlipped((f) => !f);
    toy.current?.flip();
    wake.current();
  };

  useEffect(() => {
    const el = canvas.current!, room = slot.current!, section = room.closest("section")!;
    let gone = false, raf = 0, last = 0, visible = false, press: { x: number; y: number; t: number } | null = null;

    const tick = (now: number) => {
      raf = 0;
      if (!visible || !toy.current) return;
      const busy = toy.current.frame(last ? (now - last) / 1000 : 0.016);
      last = now;
      if (busy) raf = requestAnimationFrame(tick);
    };
    wake.current = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

    const at = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const onControl = (e: Event) => (e.target as Element).closest("a, button");
    const down = (e: PointerEvent) => {
      if (e.button || onControl(e) || !toy.current?.grab(...at(e))) return;
      e.preventDefault(); // no text selection while dragging
      press = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      section.setPointerCapture(e.pointerId);
      section.style.cursor = "var(--cursor-grabbing, grabbing)";
      wake.current();
    };
    const move = (e: PointerEvent) => {
      if (press) toy.current?.drag(...at(e));
      else if (e.pointerType === "mouse") section.style.cursor = !onControl(e) && toy.current?.hit(...at(e)) ? "var(--cursor-grab, grab)" : "";
    };
    const up = (e: PointerEvent) => {
      if (!press) return;
      const tap = Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6 && e.timeStamp - press.t < 350;
      press = null;
      section.style.cursor = "";
      toy.current?.release();
      if (tap && e.type === "pointerup") flip();
      wake.current();
    };
    // On touch the page keeps scrolling, unless the finger lands on the card
    const touch = (e: TouchEvent) => { if (!onControl(e) && toy.current?.hit(...at(e.touches[0]))) e.preventDefault(); };

    const size = () => {
      const s = section.getBoundingClientRect(), r = room.getBoundingClientRect();
      toy.current?.resize({ w: s.width, dpr: Math.min(window.devicePixelRatio, 1.5), x: r.left - s.left + r.width / 2, top: r.top - s.top + 64, y: r.top - s.top + r.height * 0.635, card: Math.min(256, r.width * 0.68) });
      wake.current();
    };
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake.current(); }, { rootMargin: "-1px" });
    const arrived = new IntersectionObserver(([e]) => { if (e.isIntersecting) { toy.current?.drop(); wake.current(); arrived.disconnect(); } }, { threshold: 0.35 });
    const sized = new ResizeObserver(size);

    const start = () => {
      (hasWebGL() ? import("./lanyard") : Promise.reject(new Error("WebGL is not available")))
        .then(({ createLanyard }) => createLanyard(el, { front, back, name, role, calm }))
        .then((l) => {
          if (gone) return l.dispose();
          toy.current = l;
          l.setDark(isDark.current);
          sized.observe(section);
          seen.observe(section);
          arrived.observe(room);
          section.addEventListener("pointerdown", down);
          section.addEventListener("pointermove", move);
          section.addEventListener("pointerup", up);
          section.addEventListener("pointercancel", up);
          section.addEventListener("touchstart", touch, { passive: false });
        })
        .catch((err) => { console.warn("Showing a picture instead of the 3D badge:", err); if (!gone) setFlat(true); });
    };
    // Load it shortly before it scrolls into view, but not together with the character in the hero right above
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); start(); } }, { rootMargin: "40% 0px" });
    near.observe(section);

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      for (const ob of [near, seen, arrived, sized]) ob.disconnect();
      section.removeEventListener("pointerdown", down);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerup", up);
      section.removeEventListener("pointercancel", up);
      section.removeEventListener("touchstart", touch);
      toy.current?.dispose();
      toy.current = null;
    };
  }, [front, back, name, role, calm]);

  return (
    <div ref={slot} className={`${sky.time} h-[41rem] lg:h-[47rem] flex flex-col items-center justify-end select-none`}>
      {/* The strap hangs from this cloud. Only this wrapper is positioned: the canvas has to fill the section. */}
      <div className="relative w-full mb-auto z-30 pointer-events-none">
        <Cloud art="far6" className="top-0 left-1/2 -translate-x-1/2 w-44 md:w-48" />
      </div>
      {flat ? (
        <img src={flipped ? back : front} alt={flipped ? `Illustrated portrait of ${name}` : `Photo of ${name}`} className="my-auto w-64 aspect-[4/5] object-cover rounded-3xl border-8 border-yellow" />
      ) : (
        <>
          <canvas ref={canvas} aria-hidden="true" className="absolute left-0 z-20 w-full pointer-events-none" />
          <p className="sr-only">{`A name badge for ${name}: a photo on the front, a hand-drawn portrait on the back.`}</p>
        </>
      )}
      <button
        type="button"
        onClick={flip}
        className="font-body font-semibold text-sm text-ink px-4 py-2.5 rounded-full cartoon-border inline-flex items-center gap-2 hover:bg-ink/5 active:scale-[0.97] transition"
      >
        <RotateCw size={15} strokeWidth={2.4} />
        {flipped ? "Show the photo" : "Show the drawing"}
      </button>
    </div>
  );
}

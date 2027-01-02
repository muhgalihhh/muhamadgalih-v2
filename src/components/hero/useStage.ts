"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { introOver } from "@/components/ui/Curtain";
import type { ActName, Spot } from "./acts";
import type { Stage } from "./stage";

/** Software rendering would freeze the page, so it counts as "no WebGL" */
export const hasWebGL = () => !!document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });

/** The time of day in the sky around him, so that he changes together with it */
const nightAt = (el: Element) => Number(getComputedStyle(el).getPropertyValue("--night"));

type Options = {
  act: ActName;
  /** reduced motion: draw one moment only */
  still: boolean;
  /** wait until the canvas is near the screen and the page has settled */
  lazy?: boolean;
  /** no 3D at all */
  off?: boolean;
  before?: (stage: Stage) => void;
  after?: (stage: Stage) => void;
  onFail?: () => void;
};

/** Runs the 3D character in a canvas: loads it, keeps it sharp but smooth, and stops while it is off screen. Returns how to poke him. */
export function useStage(canvas: RefObject<HTMLCanvasElement | null>, options: Options) {
  const stage = useRef<Stage | null>(null);
  const run = useRef(() => {});
  const dark = useTheme().resolvedTheme === "dark";
  const { act, still, lazy, off } = options;

  // Newest values for the loop, without restarting it
  const live = useRef(options);
  useEffect(() => { live.current = options; });

  useEffect(() => {
    const st = stage.current;
    if (!st) return;
    st.input.still = still;
    if (!still) return; // the loop sees the rest by itself
    st.input.night = nightAt(canvas.current!);
    st.frame(0.016);
  }, [canvas, dark, still]);

  useEffect(() => {
    if (off) return;
    const el = canvas.current!;
    let gone = false, raf = 0, last = 0, visible = true, slow = 0, box = el.parentElement!.getBoundingClientRect(); // the canvas may be larger than his frame
    const phone = window.matchMedia("(pointer: coarse)").matches;
    let dpr = Math.min(window.devicePixelRatio, phone ? 2 : 1.75);

    const size = () => stage.current?.resize(el.clientWidth, el.clientHeight, dpr);
    const tick = (now: number) => {
      raf = 0;
      const st = stage.current;
      if (!st || !visible) return;
      const dt = last ? (now - last) / 1000 : 0.016;
      last = now;
      // Weak GPU: after about a second of slow frames, trade sharpness for speed
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45 && dpr > 1) { dpr = 1; slow = 0; size(); }
      st.input.night = nightAt(el);
      live.current.before?.(st);
      st.frame(dt);
      live.current.after?.(st);
      if (!live.current.still || st.busy()) raf = requestAnimationFrame(tick);
    };
    const wake = () => { last = 0; if (!raf) raf = requestAnimationFrame(tick); };
    run.current = wake;

    const move = (e: PointerEvent) => {
      const st = stage.current;
      if (!st || !visible) return;
      // seen from his face: the middle of the frame, a little above it
      st.input.px = (e.clientX - box.left - box.width / 2) / (innerWidth / 2);
      st.input.py = (box.top + box.height * .45 - e.clientY) / (innerHeight / 2);
    };
    const measure = () => { box = el.parentElement!.getBoundingClientRect(); };
    // -1px: an element that only touches the edge of the screen would still count as visible
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; measure(); if (visible) wake(); }, { rootMargin: "-1px" });
    const sized = new ResizeObserver(() => { size(); wake(); });

    const start = () => {
      // three.js stays out of the page bundle until here
      (hasWebGL() ? import("./stage") : Promise.reject(new Error("WebGL is not available")))
        .then(({ createStage }) => (gone ? null : createStage(el, "/hero/galih.glb", act, phone)))
        .then(async (st) => {
          await introOver(); // his entrance should be seen
          if (!st) return;
          if (gone) return st.dispose();
          stage.current = st;
          st.input.still = live.current.still;
          size();
          seen.observe(el);
          sized.observe(el);
          window.addEventListener("pointermove", move, { passive: true });
          window.addEventListener("scroll", measure, { passive: true });
        })
        .catch((err) => { console.warn("Showing a picture instead of the 3D character:", err); if (!gone) live.current.onFail?.(); });
    };

    let idle: ReturnType<typeof setTimeout>;
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); idle = setTimeout(start, 250); } }, { rootMargin: "500px 0px" });
    if (lazy) near.observe(el);
    else start();

    return () => {
      gone = true;
      clearTimeout(idle);
      cancelAnimationFrame(raf);
      near.disconnect();
      seen.disconnect();
      sized.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", measure);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [canvas, act, lazy, off]);

  return (spot: Spot, from: number) => { stage.current?.poke(spot, from); run.current(); };
}

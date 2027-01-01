"use client";

import { useEffect, useRef, useTransition, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import type { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";
import { Cloud, SkyColors, StarField } from "@/components/hero/Sky";
import sky from "@/components/hero/Sky.module.css";
import { PaperPlane } from "@/components/animations/Flight";
import s from "./Curtain.module.css";

const PAGES = /^\/(about|contact|works(\/[^/]+)?)?$/;
const CLOSING = 460; // ms, as in Curtain.module.css
const OPENS = 2300; // ms, --open in Curtain.module.css
// In from the left, once around the sun, and off. On a phone only the middle 370 units are on the screen.
const LOOP = "M-90 500C240 610 560 610 720 552C832 512 890 456 890 384C890 288 812 222 720 222C628 222 550 288 550 384C550 484 640 556 770 546C1010 526 1220 380 1560 90";

/** Settles once the intro has opened far enough to see the page; at once when there is none */
export const introOver = () =>
  Promise.allSettled([...document.querySelectorAll("[data-intro]")].flatMap((el) => el.getAnimations()).map((a) => a.finished));

/** Two banks of clouds that meet in the middle of the screen. They open on a sunrise when somebody
    enters the site or refreshes (the splash), and close and open again on the way to another page. */
export default function Curtain({ name }: { name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [loading, start] = useTransition();
  const calm = useReducedMotion();

  // The intro is CSS only: it also ends when the scripts are slow. data-state belongs to these effects from here on.
  useEffect(() => {
    const el = box.current!;
    if (calm || document.documentElement.classList.contains("no-intro")) el.dataset.state = "idle";
    if (el.dataset.state !== "intro") return;
    // Whoever does not want to wait: a click, a key or the wheel opens the clouds right away
    const skip = () => { if (el.dataset.state === "intro") for (const a of el.getAnimations({ subtree: true })) a.currentTime = Math.max(Number(a.currentTime), OPENS); };
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, skip, { once: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, skip));
  }, [calm]);

  useEffect(() => {
    if (calm) return;
    const leave = (e: MouseEvent) => {
      const a = (e.target as Element).closest("a"), { dataset } = box.current!;
      if (!a?.href || a.target || a.hasAttribute("download") || a.closest("dialog") || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = new URL(a.href);
      if (to.origin !== location.origin || to.pathname === location.pathname || !PAGES.test(to.pathname)) return;
      e.preventDefault(); // <Link> leaves it to us then
      if (dataset.state === "shut") return;
      dataset.state = "shut";
      const href = to.pathname + to.search + to.hash;
      router.prefetch(href, { kind: "full" as PrefetchKind }); // the page loads while the clouds close
      setTimeout(() => start(() => router.push(href)), CLOSING);
    };
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  }, [router, calm]);

  useEffect(() => {
    if (!loading && box.current!.dataset.state === "shut") box.current!.dataset.state = "idle";
  }, [loading]);

  return (
    <div
      ref={box}
      data-state="intro"
      aria-hidden="true"
      className={`${sky.time} ${s.curtain}`}
      onAnimationEnd={(e) => { if (e.target === e.currentTarget) e.currentTarget.dataset.state = "idle"; }}
    >
      <div className={s.sky}><SkyColors /><StarField /></div>
      <div data-intro className={s.sunrise}>
        <img src="/hero/sun.svg" alt="" />
        <img src="/hero/moon.svg" alt="" />
      </div>
      <div className={s.top}><Cloud art="under" className="!relative" /></div>
      <div className={s.bottom}>
        <Cloud art="low" className="!relative" />
        <p className={`${s.name} font-display font-extrabold text-ink tracking-[-0.03em] leading-none`}>
          {name.split(" ").map((word, w, words) => (
            <span key={w} className="inline-block whitespace-nowrap mx-[.13em]">
              {[...word].map((letter, i) => <span key={i} style={{ "--i": words.slice(0, w).join("").length + i } as CSSProperties}>{letter}</span>)}
            </span>
          ))}
        </p>
      </div>
      <svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" className={`${s.flight} text-ink`} fill="none" strokeLinejoin="round">
        <mask id="flown" maskUnits="userSpaceOnUse" x="-100" y="0" width="1700" height="800">
          <path d={LOOP} pathLength={1} strokeDasharray="1 1" className={s.flown} stroke="#fff" strokeWidth="14" />
        </mask>
        <path d={LOOP} mask="url(#flown)" stroke="currentColor" strokeOpacity=".45" strokeWidth="4" strokeDasharray="2 15" strokeLinecap="round" />
        <g className={s.plane} style={{ offsetPath: `path("${LOOP}")` }} stroke="#0B1F5C" strokeWidth="2.8"><g transform="scale(1.3)"><PaperPlane /></g></g>
      </svg>
      <span className={`${sky.bird} ${s.bird}`} />
    </div>
  );
}

"use client";

import { useEffect, useId, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

// With the plane on it this takes y 40 to 276. The box below has that same shape, so nothing is cut off on wide screens.
const ROUTE = "M-70 205C250 250 430 66 650 88C872 110 884 256 752 250C620 244 650 82 880 66C1100 52 1250 170 1510 74";

/** The paper plane, nose to the right, around 0,0 */
export const PaperPlane = () => (
  <>
    <path d="M46 0L-34 -24L-18 2Z" fill="#fff" />
    <path d="M46 0L-18 2L-12 22Z" fill="#BFE3FA" />
    <path d="M46 0L-12 22L-2 7Z" fill="#7CCBF8" />
    <path d="M46 0L-2 7L-30 18L-18 2Z" fill="#fff" />
  </>
);

/** Between two sections of the home page: a paper plane that flies across while you scroll. `back`: from right to left */
export default function Flight({ back = false }: { back?: boolean }) {
  const box = useRef<HTMLDivElement>(null), route = useRef<SVGPathElement>(null), plane = useRef<SVGGElement>(null);
  const flown = useId();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 90%", "end 45%"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.0005 });
  const progress = useMotionValue(0);
  const left = useTransform(progress, (p) => 1 - p);
  const calm = useReducedMotion();

  useEffect(() => {
    const line = route.current!, craft = plane.current!, total = line.getTotalLength();
    const fly = (p: number) => {
      const a = line.getPointAtLength(total * p - 2), b = line.getPointAtLength(total * p + 2);
      craft.setAttribute("transform", `translate(${b.x} ${b.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})`);
      progress.set(p);
    };
    fly(calm ? 0.72 : smooth.get()); // without motion it hangs in the air
    return calm ? undefined : smooth.on("change", fly);
  }, [calm, smooth, progress]);

  return (
    <div ref={box} aria-hidden="true" className="relative overflow-hidden pointer-events-none text-ink h-40 md:h-auto md:aspect-[1440/264]">
      <svg viewBox="0 26 1440 264" preserveAspectRatio="xMidYMid slice" className={`w-full h-full ${back ? "-scale-x-100" : ""}`} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <mask id={flown} maskUnits="userSpaceOnUse" x="-80" y="0" width="1600" height="300">
          <motion.path d={ROUTE} pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: left }} stroke="#fff" strokeWidth="12" strokeLinecap="butt" />
        </mask>
        <path ref={route} d={ROUTE} mask={`url(#${flown})`} stroke="currentColor" strokeOpacity=".32" strokeWidth="3.5" strokeDasharray="2 14" />
        <g ref={plane} stroke="#0B1F5C" strokeWidth="3.5">
          <PaperPlane />
        </g>
      </svg>
    </div>
  );
}

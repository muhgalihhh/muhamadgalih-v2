"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import s from "./Sky.module.css";

// Fixed "random" stars, the same on the server and in the browser
const rand = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);
const STARS = Array.from({ length: 64 }, () => ({ x: rand() * 1600, y: rand() ** 1.4 * 640, r: 0.9 + rand() * 1.5, big: rand() > 0.86 }));
const r1 = (n: number) => Math.round(n * 10) / 10;

function Stars({ odd }: { odd: number }) {
  return (
    <g className={s.twinkle}>
      {STARS.filter((_, i) => i % 2 === odd).map(({ x, y, r, big }) =>
        big ? (
          <path key={x} d={`M${r1(x)} ${r1(y - 9)}q1.4 7.6 9 9q-7.6 1.4 -9 9q-1.4 -7.6 -9 -9q7.6 -1.4 9 -9z`} />
        ) : (
          <circle key={x} cx={r1(x)} cy={r1(y)} r={r1(r)} />
        ),
      )}
    </g>
  );
}

export function Cloud({ art, className = "", style }: { art: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`${s.cloud} ${className}`} style={style}>
      <img src={`/hero/${art}-day.svg`} alt="" />
      <img src={`/hero/${art}-night.svg`} alt="" />
    </span>
  );
}

/** Moves up by `by` svh over the whole hero: the nearer the layer, the bigger the number */
function Layer({ progress, by, className = "", children }: { progress: MotionValue<number>; by: number; className?: string; children: React.ReactNode }) {
  const y = useTransform(progress, [0, 1], ["0svh", `${-by}svh`]);
  return (
    <motion.div className={`absolute inset-0 ${className}`} style={{ y }}>
      {children}
    </motion.div>
  );
}

export function SkyColors() {
  return (
    <>
      <div className={s.sky} />
      <div className={s.skyNight} />
      <div className={s.dusk} />
    </>
  );
}

export function StarField() {
  return (
    <svg className={s.stars} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" fill="#FFF3C9">
      <Stars odd={0} />
      <Stars odd={1} />
    </svg>
  );
}

export function SunAndMoon() {
  return (
    <div className={s.wheel}>
      <img src="/hero/sun.svg" alt="" className={s.sun} />
      <img src="/hero/moon.svg" alt="" className={s.moon} />
    </div>
  );
}

/** Everything behind the character */
export function Sky({ progress }: { progress: MotionValue<number> }) {
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <SkyColors />
      <Layer progress={progress} by={4}><StarField /></Layer>
      <Layer progress={progress} by={10}><SunAndMoon /></Layer>
      <Layer progress={progress} by={24}>
        <Cloud art="far1" className={`${s.drift} left-[4%] top-[3%] md:left-[1.5%] md:top-[10%] w-[clamp(84px,10vw,170px)]`} />
        <Cloud art="far3" className={`${s.drift} max-md:!hidden left-[80%] top-[31%] w-[clamp(70px,7vw,120px)]`} style={{ animationDelay: "-22s" }} />
        <Cloud art="far5" className={`${s.drift} left-[80%] top-[5%] md:left-[91%] md:top-[12%] w-[clamp(80px,9vw,150px)]`} style={{ animationDelay: "-9s" }} />
        <Cloud art="far3" className={`${s.drift} left-[10%] top-[46%] md:left-[22%] md:top-[50%] w-[clamp(64px,6vw,105px)]`} style={{ animationDelay: "-30s" }} />
      </Layer>
      <Layer progress={progress} by={38} className={s.birds}>
        <span className={s.flight} style={{ top: "51%", animationDelay: "-13s" }}>
          <span className={s.bird} style={{ width: "clamp(38px, 4.4vw, 68px)" }} />
          <span className={`${s.bird} absolute`} style={{ width: "clamp(26px, 3vw, 46px)", right: "150%", top: "70%", animationDelay: "-.25s" }} />
          <span className={`${s.bird} absolute`} style={{ width: "clamp(24px, 2.7vw, 42px)", right: "190%", top: "-40%", animationDelay: "-.4s" }} />
        </span>
        <span className={s.flight} style={{ top: "7%", animationDuration: "47s", animationDelay: "-24s" }}>
          <span className={s.bird} style={{ width: "clamp(20px, 2.2vw, 34px)", animationDelay: "-.1s" }} />
        </span>
      </Layer>
      <Layer progress={progress} by={62}>
        <Cloud art="mid" style={{ left: "50%", top: "calc(100% + 24svh)", width: "max(100vw, 150svh, 900px)", transform: "translate(-50%, -100%)" }} />
      </Layer>
    </div>
  );
}

/** The cloud bank in front of the character. At the end of the hero it rises and swallows him. */
export function CloudBank({ progress }: { progress: MotionValue<number> }) {
  const y = useTransform(progress, [0, 0.45, 1], ["-14svh", "-22svh", "-54svh"]);
  return (
    <motion.div className={`${s.bank} pointer-events-none`} style={{ y }} aria-hidden="true">
      <Cloud art="front" className="!relative" />
    </motion.div>
  );
}

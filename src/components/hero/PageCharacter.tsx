"use client";

import { useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { ActName } from "./acts";
import { useStage } from "./useStage";
import s from "./Sky.module.css";

/** Galih on the other pages. The first thing to see is a still of the act; the 3D takes over from the same moment. */
export default function PageCharacter({ act, className }: { act: Exclude<ActName, "home">; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const still = useReducedMotion() ?? false; // then the still is all there is
  useStage(canvas, { act, still, lazy: true, off: still, after: () => { if (!live) setLive(true); } });

  return (
    <span className={`${s.cloud} ${s.figure} ${className}`} data-live={live && !still}>
      <img src={`/hero/galih-${act}-day.webp`} alt="" loading={act === "bye" ? "lazy" : undefined} />
      <img src={`/hero/galih-${act}-night.webp`} alt="" loading={act === "bye" ? "lazy" : undefined} />
      <canvas ref={canvas} />
    </span>
  );
}

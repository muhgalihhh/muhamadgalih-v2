"use client";

import { useRef, useState } from "react";
import { useReducedMotion, type MotionValue } from "framer-motion";
import { useStage } from "./useStage";
import s from "./Sky.module.css";

export default function HeroCharacter({ progress, name }: { progress: MotionValue<number>; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [flat, setFlat] = useState(false); // no usable WebGL: show a rendered picture instead
  const poke = useStage(canvas, {
    act: "home",
    still: useReducedMotion() ?? false,
    before: (st) => { st.input.scroll = progress.get(); },
    after: (st) => {
      if (!spot.current || !bubble.current) return;
      const { x, y, unit } = st.at, says = st.says();
      spot.current.style.cssText = `left:50%;top:0;transform:translate(${x}px,${y}px);--u:${unit}px`; // stays with him when he jumps
      bubble.current.dataset.on = says ? "1" : "0";
      if (says && says !== bubble.current.textContent) bubble.current.textContent = says; // keeps its words while it fades
    },
    onFail: () => setFlat(true),
  });

  return (
    // --u is one unit of the 3D scene in pixels, see the camera in acts.ts
    <div className="absolute inset-0 pointer-events-none short:translate-x-[24vw] [--u:min(calc(100svh/13.6),calc(100vw/7.9))] landscape:[--u:calc(100svh/12.3)]">
      {flat ? (
        <picture>
          <source media="(orientation: portrait)" srcSet="/hero/galih-tall.webp" />
          <img src="/hero/galih.webp" alt="" className={`${s.flat} absolute inset-x-0 bottom-0 w-full h-[57%] landscape:h-[51.5%] object-cover object-top landscape:object-contain landscape:object-bottom`} />
        </picture>
      ) : (
        <canvas ref={canvas} className="absolute inset-y-0 left-1/2 -translate-x-1/2 h-full w-[min(100vw,150svh)]" aria-hidden="true" />
      )}
      {/* the top of his hair; until the 3D is there, where it is in the picture */}
      <div ref={spot} className="absolute left-[55%] top-[46.5%] landscape:left-1/2 landscape:top-[52.5%]">
        {/* the bubble starts next to his hair; a long word on a narrow screen pushes it back to the left */}
        <div className="absolute left-0 bottom-[calc(var(--u)*-.75)] w-[calc(45vw-10px)] landscape:w-[calc(50vw-10px)] short:w-[calc(26vw-10px)] flex before:basis-[calc(var(--u)*1.7)]">
          <span
            ref={bubble}
            data-on={flat ? "1" : "0"}
            aria-hidden="true"
            className={`${s.bubble} shrink-0 whitespace-nowrap bg-white text-[#1B1F4B] font-display font-extrabold text-2xl md:text-4xl leading-none px-4 py-2.5 md:px-6 md:py-4 rounded-[1.4em] rounded-bl-[.2em] border-[3px] border-[#0B1F5C]`}
          >
            Hi!
          </span>
        </div>
        {!flat && (
          <button
            type="button"
            onClick={(e) => {
              if (!e.detail) return poke("head", 1); // from the keyboard: no position
              const box = e.currentTarget.getBoundingClientRect(), x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.width;
              poke(y > 1 ? "body" : "head", x * 2 - 1); // his head is as high as the button is wide
            }}
            aria-label={`Poke ${name}`}
            className="pointer-events-auto absolute left-[calc(var(--u)*-2.1)] top-0 w-[calc(var(--u)*4.2)] h-[calc(var(--u)*6.6)] landscape:h-[calc(var(--u)*5.2)] rounded-[3rem] cursor-pointer focus-visible:outline-3 focus-visible:outline-white"
          />
        )}
      </div>
    </div>
  );
}

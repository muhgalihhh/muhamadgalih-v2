"use client";

import { useRef, useState } from "react";
import { useReducedMotion, type MotionValue } from "framer-motion";
import { useStage } from "./useStage";
import s from "./Sky.module.css";

export default function HeroCharacter({ progress, name }: { progress: MotionValue<number>; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [flat, setFlat] = useState(false); // no usable WebGL: show a rendered picture instead
  const stage = useStage(canvas, {
    act: "home",
    still: useReducedMotion() ?? false,
    before: (st) => { st.input.scroll = progress.get(); },
    after: (st) => { if (bubble.current) bubble.current.dataset.on = st.waving() ? "1" : "0"; },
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
      <span
        ref={bubble}
        data-on={flat ? "1" : "0"}
        aria-hidden="true"
        className={`${s.bubble} absolute left-[calc(55%+var(--u)*1.7)] landscape:left-[calc(50%+var(--u)*1.75)] top-[45%] landscape:top-[50%] bg-white text-[#1B1F4B] font-display font-extrabold text-2xl md:text-4xl leading-none px-4 py-2.5 md:px-6 md:py-4 rounded-[1.4em] rounded-bl-[.2em] border-[3px] border-[#0B1F5C]`}
      >
        Hi!
      </span>
      <button
        type="button"
        onClick={() => stage.current?.greet()}
        aria-label={`Wave at ${name}`}
        className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-[17%] top-1/2 w-[calc(var(--u)*4.2)] rounded-[3rem] cursor-pointer focus-visible:outline-3 focus-visible:outline-white"
      />
    </div>
  );
}

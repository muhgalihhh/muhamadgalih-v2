"use client";

import { useTheme } from "@/components/providers/ThemeProvider";
import sky from "@/components/hero/Sky.module.css";

/** Click: the sun goes down and the moon comes up, together with the sky in the hero. All CSS, see Sky.module.css. */
export default function ThemeToggle() {
  const { resolvedTheme, toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className={`${sky.time} ${sky.porthole} w-11 h-11 shrink-0 cursor-pointer border-2 border-white/70 hover:scale-105 active:scale-90`}
    >
      <span className={sky.orbit} aria-hidden="true">
        <img src="/hero/sun.svg" alt="" />
        <img src="/hero/moon.svg" alt="" />
      </span>
    </button>
  );
}

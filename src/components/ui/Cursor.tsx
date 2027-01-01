"use client";

import { useEffect } from "react";

/** Turns the cursors in globals.css on, and lets the arrow fall asleep when the mouse rests */
export default function Cursor() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    let nap: ReturnType<typeof setTimeout>;
    const wake = () => {
      if (root.dataset.cursor !== "awake") root.dataset.cursor = "awake";
      clearTimeout(nap);
      nap = setTimeout(() => { root.dataset.cursor = "asleep"; }, 6000);
    };
    wake();
    const events = ["pointermove", "pointerdown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      clearTimeout(nap);
      events.forEach((e) => window.removeEventListener(e, wake));
      delete root.dataset.cursor;
    };
  }, []);
  return null;
}

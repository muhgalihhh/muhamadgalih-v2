"use client";

import { createContext, useContext, useEffect, useState } from "react";

interface ThemeContextValue {
  resolvedTheme: "light" | "dark";
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  resolvedTheme: "light",
  toggle: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [resolved, setResolved] = useState<"light" | "dark">("light");

  const apply = (theme: "light" | "dark") => {
    setResolved(theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  };

  // The visitor's choice, else that of the system: the same rule as the script in app/layout.tsx
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const resolve = () => {
      const stored = localStorage.getItem("theme");
      apply(stored === "light" || stored === "dark" ? stored : mq.matches ? "dark" : "light");
    };
    resolve();
    mq.addEventListener("change", resolve);
    return () => mq.removeEventListener("change", resolve);
  }, []);

  const toggle = () => {
    const next = resolved === "dark" ? "light" : "dark";
    apply(next);
    localStorage.setItem("theme", next);
  };

  return (
    <ThemeContext.Provider value={{ resolvedTheme: resolved, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

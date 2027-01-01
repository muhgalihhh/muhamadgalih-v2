"use client";

import { useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { GLASS, Highlight, isCurrent, Pending } from "@/components/ui/navParts";

const LINKS = [
  { label: "About", href: "/about" },
  { label: "Works", href: "/works" },
  { label: "Contact", href: "/contact" },
];

const onScroll = (update: () => void) => {
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
};

/** Open and wide at the top of a page; once you scroll it draws together into a floating glass pill */
export default function Navbar({ alias }: { alias: string }) {
  const scrolled = useSyncExternalStore(onScroll, () => window.scrollY > 50, () => false);
  const pathname = usePathname();
  const [hovered, setHovered] = useState<string | null>(null);
  const lit = hovered ?? LINKS.find((l) => isCurrent(pathname, l.href))?.href;

  return (
    <motion.nav layoutRoot layoutScroll aria-label="Main" className="fixed inset-x-0 top-0 z-[100] hidden md:block px-4 pointer-events-none">
      <div
        className={`mx-auto grid grid-cols-[1fr_auto_1fr] items-center rounded-full pointer-events-auto transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${
          scrolled ? `max-w-[47rem] mt-3 p-2 pl-6 ${GLASS}` : "max-w-full mt-2 p-2 lg:px-6"
        }`}
      >
        <Link href="/" className="justify-self-start flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="font-display font-extrabold text-2xl text-ink">MG</span>
          {alias && <span className="font-display font-semibold text-base text-ink/70">/ {alias}</span>}
        </Link>

        <div className="flex" onMouseLeave={() => setHovered(null)}>
          {LINKS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={isCurrent(pathname, href) ? "page" : undefined}
              onMouseEnter={() => setHovered(href)}
              className={`relative isolate flex items-center gap-1.5 h-11 px-5 rounded-full font-body font-semibold transition-colors ${lit === href ? "text-navy" : "text-ink"}`}
            >
              {lit === href && <Highlight id="nav-highlight" />}
              <Pending size={13} />
              {label}
            </Link>
          ))}
        </div>

        <div className="justify-self-end flex items-center gap-2.5">
          <ThemeToggle />
          <Link href="/contact" className="bg-navy text-cream border border-cream/25 font-body font-semibold h-11 px-5 rounded-full hover:opacity-90 active:scale-[0.97] transition flex items-center gap-1.5 whitespace-nowrap">
            <Pending size={14} />
            Hire me
          </Link>
        </div>
      </div>
    </motion.nav>
  );
}

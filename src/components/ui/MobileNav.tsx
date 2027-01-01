"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderOpen, Home, Mail, User } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { GLASS, Highlight, isCurrent, Pending } from "@/components/ui/navParts";

const LINKS = [
  { label: "Home", href: "/", Icon: Home },
  { label: "About", href: "/about", Icon: User },
  { label: "Works", href: "/works", Icon: FolderOpen },
  { label: "Contact", href: "/contact", Icon: Mail },
];

/** A floating glass dock; the yellow highlight slides to the page you open */
export default function MobileNav() {
  const pathname = usePathname();

  return (
    <motion.nav layoutRoot layoutScroll aria-label="Main" className="md:hidden fixed inset-x-0 bottom-[calc(.75rem+env(safe-area-inset-bottom))] z-[200] px-4 pointer-events-none">
      <div className={`mx-auto max-w-sm flex items-center p-1.5 pr-3 rounded-full pointer-events-auto ${GLASS}`}>
        {LINKS.map(({ label, href, Icon }) => {
          const current = isCurrent(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className={`relative isolate flex-1 flex flex-col items-center justify-center gap-1 h-13 rounded-full font-body font-semibold text-[11px] leading-none transition duration-200 active:scale-90 ${current ? "text-navy" : "text-ink"}`}
            >
              {current && <Highlight id="dock-highlight" />}
              <Pending size={20}>
                <Icon size={20} strokeWidth={current ? 2.4 : 1.9} aria-hidden="true" />
              </Pending>
              {label}
            </Link>
          );
        })}
        <span aria-hidden="true" className="w-px h-7 bg-ink/12 mx-2.5" />
        <ThemeToggle />
      </div>
    </motion.nav>
  );
}

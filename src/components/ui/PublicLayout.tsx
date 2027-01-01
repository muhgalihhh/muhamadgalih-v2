"use client";

import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import Curtain from "./Curtain";
import Cursor from "./Cursor";
import Navbar from "./Navbar";
import MobileNav from "./MobileNav";
import MusicPlayer from "./MusicPlayer";
import PageviewTracker from "@/components/analytics/PageviewTracker";
import Footer from "./Footer";
import type { Profile } from "@/types/portfolio";

interface PublicLayoutProps {
  children: React.ReactNode;
  musicUrl?: string | null;
  songTitle?: string | null;
  profile?: Profile | null;
  alias?: string;
}

export default function PublicLayout({ children, musicUrl, songTitle, profile = null, alias = "" }: PublicLayoutProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  return (
    // Honour the OS "reduce motion" setting for every Framer Motion animation.
    <MotionConfig reducedMotion="user">
      {!isAdmin && <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[400] focus:bg-yellow focus:text-navy focus:font-body focus:font-semibold focus:px-5 focus:py-3 focus:rounded-full">Skip to content</a>}
      {!isAdmin && <Curtain name={profile?.name || "Muhamad Galih"} />}
      {!isAdmin && <Cursor />}
      {!isAdmin && <Navbar alias={alias} />}
      {!isAdmin && <PageviewTracker />}
      <div id="content" tabIndex={-1} className="outline-none">{children}</div>
      {!isAdmin && <Footer profile={profile} invite={pathname !== "/contact"} />}
      {!isAdmin && <MobileNav />}
      {!isAdmin && <MusicPlayer musicUrl={musicUrl} songTitle={songTitle} alias={alias} />}
    </MotionConfig>
  );
}

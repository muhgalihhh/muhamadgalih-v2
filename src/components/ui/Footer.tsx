"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { Cloud, SkyColors, StarField, SunAndMoon } from "@/components/hero/Sky";
import PageCharacter from "@/components/hero/PageCharacter";
import s from "@/components/hero/Sky.module.css";
import Contact from "@/components/sections/Contact";
import CvDownload from "./CvDownload";
import { listCvs } from "@/lib/cvs";
import { getSocials } from "@/lib/socials";
import type { Profile } from "@/types/portfolio";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/works", label: "Works" },
  { href: "/contact", label: "Contact" },
];

const LINK = "inline-flex items-center gap-2 py-1 underline-offset-4 decoration-2 hover:underline";

/** The end of every page is the end of the day: the sun goes down and Galih waves goodbye.
    `invite` is left out on the contact page, which already is the invitation. */
export default function Footer({ profile, invite = true }: { profile: Profile | null; invite?: boolean }) {
  const email = profile?.email || "galihslank79@gmail.com";

  return (
    <footer id="contact" className={`${s.time} text-ink`}>
      <div className={`${s.header} ${s.closing} relative overflow-hidden lg:min-h-[46rem]`}>
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <SkyColors />
          <StarField />
          <SunAndMoon />
          <div className={s.birds}>
            <span className={s.flight} style={{ top: "38%", animationDelay: "-19s" }}>
              <span className={s.bird} style={{ width: "2.6rem" }} />
              <span className={`${s.bird} absolute`} style={{ width: "1.8rem", right: "150%", top: "60%", animationDelay: "-.25s" }} />
            </span>
          </div>
          <Cloud art="under" className={s.under} />
          <PageCharacter act="bye" className="bottom-4 lg:bottom-[calc(max(100vw,1080px)*.037)] max-lg:left-1/2 max-lg:-translate-x-1/2 lg:right-[2%] w-[23rem] lg:w-[33rem]" />
          <div className={s.bank}><Cloud art="low" className="!relative" /></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-6 md:px-12 pt-[calc(max(100vw,1080px)*.172+3rem)] pb-[20rem] lg:pb-[calc(max(100vw,1080px)*.117+3rem)]">
          {invite && <Contact email={email} />}
          <nav aria-label="Footer" className="font-display font-bold text-xl md:text-2xl flex flex-wrap gap-x-7 gap-y-1">
            {NAV.map((n) => <Link key={n.href} href={n.href} className={LINK}>{n.label}</Link>)}
          </nav>
          <ul className="font-body font-semibold text-sm md:text-base flex flex-wrap gap-x-6 gap-y-1 mt-4 lg:max-w-[31rem]">
            {getSocials(profile).map(({ label, href, Icon }) => (
              <li key={label}><a href={href} target="_blank" rel="noopener noreferrer" className={LINK}><Icon size={16} /> {label}</a></li>
            ))}
            {listCvs(profile).length > 0 && <li><CvDownload profile={profile} iconSize={16} className={LINK} /></li>}
          </ul>
        </div>
      </div>

      {/* On a phone the padding clears the fixed bottom navigation */}
      <div className={`${s.ground} pt-2 pb-[calc(72px_+_env(safe-area-inset-bottom)_+_2.5rem)] md:pb-10`}>
        <div className="max-w-7xl mx-auto px-6 md:px-12 md:max-xl:pr-28 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <p className="font-display font-extrabold text-2xl leading-none">MG{profile?.alias && <span className="text-muted font-bold"> / {profile.alias}</span>}</p>
            <p className="font-body text-sm text-muted mt-2">© {new Date().getFullYear()} {profile?.name || "Muhamad Galih"}. {profile?.tagline || "Engineer by day, illustrator by night."}</p>
          </div>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className={`${LINK} font-body font-semibold text-sm cursor-pointer`}>
            Back to top <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useLinkStatus } from "next/link";

/** Frosted glass, shared by the bar on top and the dock on a phone */
export const GLASS = "bg-white/80 [.dark_&]:bg-[#1B1F4B]/80 backdrop-blur-xl backdrop-saturate-150 ring-1 ring-ink/10 shadow-[0_10px_36px_-10px_rgb(17_19_46/.35)]";

/** A project page still belongs to Works */
export const isCurrent = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/** The yellow highlight: one per bar, it slides to whichever link renders it */
export function Highlight({ id }: { id: string }) {
  return <motion.span layoutId={id} aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-yellow" transition={{ type: "spring", stiffness: 420, damping: 32 }} />;
}

/** Inside a <Link>: a spinner while its page is on the way, otherwise the children */
export function Pending({ size, children }: { size: number; children?: React.ReactNode }) {
  return useLinkStatus().pending ? <Loader2 size={size} className="animate-spin" aria-hidden="true" /> : children;
}

"use client";

import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import Modal, { MAIN_BUTTON } from "@/components/ui/Modal";
import ProjectCarousel from "@/components/works/ProjectCarousel";
import type { GalleryItem } from "@/types/portfolio";

export default function GalleryDetailModal({ item, onClose }: { item: GalleryItem | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {item && (
        <Modal title={item.title || "Gallery item"} lead={<span className="capitalize">{item.category}</span>} onClose={onClose}>
          <ProjectCarousel images={item.image_urls} title={item.title || "Gallery item"} />
          {item.description && <p className="font-body text-ink/80 leading-relaxed">{item.description}</p>}
          {item.slug && <Link href={`/works/${item.slug}`} className={`${MAIN_BUTTON} self-start`}>View full details</Link>}
        </Modal>
      )}
    </AnimatePresence>
  );
}

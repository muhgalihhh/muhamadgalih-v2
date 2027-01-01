"use client";

import { AnimatePresence } from "framer-motion";
import { Download } from "lucide-react";
import Modal, { ROUND_BUTTON } from "@/components/ui/Modal";
import type { ProjectLink } from "@/types/portfolio";

export default function PdfPreviewModal({ link, onClose }: { link: ProjectLink | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {link && (
        <Modal
          fill
          title={link.label}
          onClose={onClose}
          action={<a href={link.url} download aria-label="Download" title="Download" className={ROUND_BUTTON}><Download size={18} /></a>}
        >
          <iframe src={link.url} title={link.label} className="flex-1 w-full bg-white" />
        </Modal>
      )}
    </AnimatePresence>
  );
}

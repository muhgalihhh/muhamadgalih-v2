"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import ProjectLinks from "@/components/works/ProjectLinks";
import PdfPreviewModal from "@/components/works/PdfPreviewModal";
import type { Project, ProjectLink } from "@/types/portfolio";

export default function ProjectHeader({
  project,
  categoryLabel,
  experience,
}: {
  project: Pick<Project, "title" | "tech_stack" | "links">;
  categoryLabel: string;
  experience: { role: string; company: string } | null;
}) {
  const [previewLink, setPreviewLink] = useState<ProjectLink | null>(null);

  const chip = "font-body text-sm font-semibold bg-white/55 text-navy px-3 py-1 rounded-full";

  return (
    <>
      <PageHeader title={project.title}>
        <ul className="flex flex-wrap gap-2">
          <li className={`${chip} capitalize`}>{categoryLabel}</li>
          {project.tech_stack.map((t) => <li key={t} className={chip}>{t}</li>)}
        </ul>
        {experience && <p>Made as {experience.role} at {experience.company}</p>}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
          <ProjectLinks
            links={project.links}
            onPreviewPdf={setPreviewLink}
            linkClassName="inline-flex items-center gap-2 bg-yellow text-ink font-body font-semibold text-sm px-5 py-2.5 rounded-full hover:-translate-y-0.5 active:translate-y-0 transition-transform"
          />
          <Link href="/works" className="inline-flex items-center gap-1.5 font-semibold text-base underline underline-offset-4 decoration-ink/30 hover:decoration-ink">
            <ArrowLeft size={16} /> All works
          </Link>
        </div>
      </PageHeader>
      <PdfPreviewModal link={previewLink} onClose={() => setPreviewLink(null)} />
    </>
  );
}

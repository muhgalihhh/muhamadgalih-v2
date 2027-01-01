"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { Award, Users, Images } from "lucide-react";
import AnimatedText from "@/components/animations/AnimatedText";
import ScrollReveal from "@/components/animations/ScrollReveal";
import { TRACKS } from "@/lib/tracks";
import Modal, { Lightbox } from "@/components/ui/Modal";
import PageHeader from "@/components/ui/PageHeader";
import SkillIcon from "@/components/ui/SkillIcon";
import PdfThumbnail from "@/components/ui/PdfThumbnail";
import Pagination, { usePaged } from "@/components/ui/Pagination";
import PdfPreviewModal from "@/components/works/PdfPreviewModal";
import type { Experience, Education, Certificate, Organization, ProjectLink, ProjectCategoryRow } from "@/types/portfolio";

const staticExperience = [
  {
    id: "e1",
    role: "Full-Stack Engineer",
    company: "Freelance / Personal Projects",
    company_logo_url: null,
    company_logo_emoji: "⚡",
    period: "2023 · Present",
    start_date: "2023-01-01",
    end_date: null,
    color_class: "bg-violet",
    text_color_class: "text-cream",
    points: [
      "Built end-to-end web apps with Next.js, Supabase, and TypeScript",
      "Designed and implemented REST APIs with Node.js and PostgreSQL",
      "Delivered pixel-perfect UIs with Tailwind CSS and Framer Motion",
    ],
    images: [],
    order_index: 0,
    created_at: "",
  },
  {
    id: "e2",
    role: "UI/UX Designer",
    company: "Various Clients",
    company_logo_url: null,
    company_logo_emoji: "🎨",
    period: "2022 · 2023",
    start_date: "2022-01-01",
    end_date: "2023-12-31",
    color_class: "bg-coral",
    text_color_class: "text-cream",
    points: [
      "Crafted 40+ screen fintech mobile app UI in Figma",
      "Led brand identity design for an Indonesian startup",
      "Conducted user research and usability testing sessions",
    ],
    images: [],
    order_index: 1,
    created_at: "",
  },
  {
    id: "e3",
    role: "Freelance Illustrator",
    company: "Self-employed",
    company_logo_url: null,
    company_logo_emoji: "✏️",
    period: "2021 · Present",
    start_date: "2021-01-01",
    end_date: null,
    color_class: "bg-yellow",
    text_color_class: "text-ink",
    points: [
      "Created original character illustration series using Procreate",
      "Designed vector artwork with Adobe Illustrator for print and digital",
      "Produced motion graphics and animated illustrations",
    ],
    images: [],
    order_index: 2,
    created_at: "",
  },
];

const staticEducation: Education[] = [
  { id: "e1", institution: "Universitas Jenderal Soedirman", degree: "B.Sc. Computer Science", institution_logo_url: null, institution_logo_emoji: "🎓", period: "2022 · Present", start_date: "2022-08-01", end_date: null, gpa: "3.78 / 4.00", color_class: "bg-sky", text_color_class: "text-ink", points: ["Thesis on topic modeling for research trend analysis, using BERTopic and a supporting interactive dashboard."], order_index: 0, created_at: "" },
];

const staticOrganizations: Organization[] = [
  { id: "o1", name: "Google Developer Student Club", role: "UI/UX Lead",       period: "2022 · 2023",    start_date: "2022-01-01", end_date: "2023-12-31", description: "Led UI/UX initiatives and workshops, mentoring members on design fundamentals.", images: [], icon: "LuRocket",  logo_url: null, color_class: "bg-sky",  text_color_class: "text-ink", order_index: 0, created_at: "" },
  { id: "o2", name: "University Design Club",        role: "Creative Director", period: "2021 · 2023",    start_date: "2021-01-01", end_date: "2023-12-31", description: "Directed the creative team and set the visual direction for campus events.", images: [], icon: "LuPalette", logo_url: null, color_class: "bg-mint", text_color_class: "text-ink", order_index: 1, created_at: "" },
  { id: "o3", name: "Open Source Community",         role: "Contributor",       period: "2022 · Present", start_date: "2022-01-01", end_date: null,         description: "Contributed code, docs, and design feedback to open-source projects.", images: [], icon: "LuCode",    logo_url: null, color_class: "bg-pink", text_color_class: "text-ink", order_index: 2, created_at: "" },
];

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-violet";
const TILE = `group relative block w-full rounded-xl overflow-hidden ring-1 ring-ink/10 bg-ink/5 cursor-pointer ${FOCUS}`;
const ZOOM = "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105";

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <AnimatedText as="h2" text={title} className="font-display font-extrabold text-ink text-[clamp(2.25rem,5vw,4rem)] leading-none mb-10 md:mb-14" />
        {children}
      </div>
    </section>
  );
}

/** A job or a degree: when on the left, what on the right. Its colour from the CMS lives on in the logo tile. */
function Entry({ when, note, title, place, logo, icon, tint, points, children }: { when: string; note?: string; title: string; place: string; logo: string | null; icon: string | null; tint: string; points: string[]; children?: React.ReactNode }) {
  return (
    <ScrollReveal once>
      <article className="grid md:grid-cols-[12rem_1fr] gap-x-10 gap-y-4 py-9 md:py-12 border-t border-ink/12">
        <p className="font-body text-sm md:text-base text-muted md:pt-3">
          {when}
          {note && <span className="block mt-0.5">{note}</span>}
        </p>
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            {(logo || icon) && (
              <span className={`card-surface ${tint} w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden`}>
                {logo ? <img src={logo} alt="" className="w-full h-full object-cover" /> : <SkillIcon icon={icon!} className="w-6 h-6" />}
              </span>
            )}
            <div>
              <h3 className="font-display font-bold text-ink text-xl md:text-2xl leading-tight text-balance">{title}</h3>
              <p className="font-body text-muted text-sm md:text-base mt-1">{place}</p>
            </div>
          </div>
          {points.length > 0 && (
            <ul className="mt-5 space-y-2 max-w-[70ch] list-disc pl-5 marker:text-ink/30 font-body text-ink/80 text-sm md:text-base leading-relaxed">
              {points.map((pt) => <li key={pt}>{pt}</li>)}
            </ul>
          )}
          {children}
        </div>
      </article>
    </ScrollReveal>
  );
}

const PHOTO_LIMIT = 7;

function Photos({ urls, alt, onOpen }: { urls: string[]; alt: string; onOpen: (url: string) => void }) {
  const [all, setAll] = useState(false);
  const more = urls.length - PHOTO_LIMIT;
  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-7">
        {(all ? urls : urls.slice(0, PHOTO_LIMIT)).map((url) => (
          <button key={url} type="button" onClick={() => onOpen(url)} className={`${TILE} aspect-square`}>
            <img src={url} alt={alt} loading="lazy" className={ZOOM} />
          </button>
        ))}
        {!all && more > 0 && (
          <button type="button" onClick={() => setAll(true)} aria-label={`Show ${more} more photos`} className={`${TILE} aspect-square`}>
            <img src={urls[PHOTO_LIMIT]} alt="" loading="lazy" className={ZOOM} />
            <span className="absolute inset-0 bg-navy/65 flex items-center justify-center font-display font-extrabold text-cream text-lg">+{more}</span>
          </button>
        )}
      </div>
      {all && more > 0 && (
        <button type="button" onClick={() => setAll(false)} className="mt-3 font-body font-semibold text-sm text-muted hover:text-ink transition-colors">
          Show fewer photos
        </button>
      )}
    </>
  );
}

const LINKED_LIMIT = 3;

function LinkedProjects({ exp, categories = [] }: { exp: Experience; categories?: ProjectCategoryRow[] }) {
  const all = exp.linked_projects ?? [];
  if (!all.length) return null;
  const track = TRACKS.find((t) => t.id === categories.find((c) => c.slug === all[0].category)?.track);
  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-7 mt-7">
        {all.slice(0, LINKED_LIMIT).map((p) => (
          <Link key={p.id} href={`/works/${p.slug}`} className={`group block self-start rounded-xl ${FOCUS}`}>
            <span className={`card-surface relative flex items-center justify-center aspect-[4/3] rounded-xl overflow-hidden ring-1 ring-ink/10 ${p.color_class} ${p.text_color_class}`}>
              {p.image_urls[0] ? <img src={p.image_urls[0]} alt="" loading="lazy" className={ZOOM} /> : <SkillIcon icon={p.emoji} className="w-10 h-10" />}
            </span>
            <span className="block font-body font-semibold text-ink text-sm leading-snug mt-2.5 line-clamp-2 group-hover:underline underline-offset-4">{p.title}</span>
          </Link>
        ))}
      </div>
      {all.length > LINKED_LIMIT && (
        <Link href={track ? `/works?track=${track.id}` : "/works"} className="inline-block mt-6 font-body font-semibold text-ink underline underline-offset-4 decoration-ink/30 hover:decoration-ink">
          See all {all.length} projects
        </Link>
      )}
    </>
  );
}

interface Props {
  dbExperiences?: Experience[];
  dbEducation?: Education[];
  dbCertificates?: Certificate[];
  dbOrganizations?: Organization[];
  dbCategories?: ProjectCategoryRow[];
  name?: string;
  alias?: string;
}

export default function AboutContent({ dbExperiences, dbEducation, dbCertificates, dbOrganizations, dbCategories, name = "Muhamad Galih", alias = "" }: Props) {
  const experience: Experience[] = dbExperiences?.length ? dbExperiences : staticExperience;
  const education: Education[] = dbEducation?.length ? dbEducation : staticEducation;
  const certificates: Certificate[] = dbCertificates ?? [];
  const organizations: Organization[] = dbOrganizations?.length ? dbOrganizations : staticOrganizations;
  // Projects done at the place you studied are coursework: they belong to the degree, not to the jobs
  const coursework = (edu: Education) => experience.filter((e) => e.company === edu.institution);
  const jobs = experience.filter((e) => !education.some((edu) => edu.institution === e.company));
  const sections = [
    { id: "experience", label: "Work experience" },
    { id: "education", label: "Education" },
    { id: "organizations", label: "Organizations" },
    ...(certificates.length ? [{ id: "certificates", label: "Certificates" }] : []),
  ];
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<ProjectLink | null>(null);
  // 6 per page = two rows of three; keeps PDF thumbnails from all rendering at once
  const certs = usePaged(certificates, 6);

  return (
    <main>
      <PageHeader title="About me" pose="about">
        <p>
          I&apos;m <strong className="font-bold">{name}</strong>
          {alias && <>, also known as <strong className="font-bold">{alias}</strong></>}. Full-Stack Engineer,
          UI/UX Designer, Illustrator, and Data Scientist based in Indonesia. I bridge the gap
          between technical precision, data-driven thinking, and artistic creativity.
        </p>
        <p>
          Whether it&apos;s architecting a scalable backend, crafting pixel-perfect interfaces,
          or drawing original characters, they all get pulled through the same filter:
          does this actually feel good to use?
        </p>
        <nav aria-label="On this page" className="flex flex-wrap gap-2 pt-2">
          {sections.map((x) => <a key={x.id} href={`#${x.id}`} className="font-semibold text-sm md:text-base bg-white/55 text-navy px-4 py-2 rounded-full hover:bg-white transition-colors">{x.label}</a>)}
        </nav>
      </PageHeader>

      <Section id="experience" title="Work experience">
        {jobs.map((exp) => (
          <Entry key={exp.id} when={exp.period} title={exp.role} place={exp.company} logo={exp.company_logo_url} icon={exp.company_logo_emoji} tint={`${exp.color_class} ${exp.text_color_class}`} points={exp.points}>
            <LinkedProjects exp={exp} categories={dbCategories} />
            {exp.images.length > 0 && <Photos urls={exp.images} alt={exp.company} onOpen={setLightbox} />}
          </Entry>
        ))}
      </Section>

      <Section id="education" title="Education">
        {education.map((edu) => (
          <Entry key={edu.id} when={edu.period} note={edu.gpa ? `GPA ${edu.gpa}` : undefined} title={edu.degree} place={edu.institution} logo={edu.institution_logo_url} icon={edu.institution_logo_emoji} tint={`${edu.color_class} ${edu.text_color_class}`} points={edu.points}>
            {coursework(edu).map((exp) => (
              <div key={exp.id} className="mt-9">
                <p className="font-display font-bold text-ink text-lg">{exp.role}</p>
                <LinkedProjects exp={exp} categories={dbCategories} />
              </div>
            ))}
          </Entry>
        ))}
      </Section>

      <Section id="organizations" title="Organizations">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {organizations.map((org) => (
            <ScrollReveal key={org.id} variant="scale-in" once>
              <button type="button" onClick={() => setActiveOrg(org)} className={`group block w-full text-left cursor-pointer rounded-2xl ${FOCUS}`}>
                <span className={`card-surface relative flex items-center justify-center aspect-[3/2] rounded-2xl overflow-hidden ring-1 ring-ink/10 ${org.color_class} ${org.text_color_class}`}>
                  {org.images[0]
                    ? <img src={org.images[0]} alt="" loading="lazy" className={ZOOM} />
                    : org.icon ? <SkillIcon icon={org.icon} className="w-14 h-14" /> : <Users size={56} strokeWidth={1.5} />}
                  {org.images.length > 1 && (
                    <span className="absolute top-3 right-3 flex items-center gap-1 bg-black/55 text-cream font-body text-xs font-semibold px-2 py-1 rounded-full">
                      <Images size={12} /> {org.images.length}
                    </span>
                  )}
                </span>
                <span className="flex items-start gap-3 mt-5">
                  {org.logo_url && <img src={org.logo_url} alt="" className="w-10 h-10 object-contain rounded-lg shrink-0" />}
                  <span>
                    <span className="block font-display font-bold text-ink text-xl leading-tight text-balance group-hover:underline underline-offset-4 decoration-2">{org.name}</span>
                    <span className="block font-body text-muted text-sm mt-1.5">{org.role}</span>
                    <span className="block font-body text-muted text-sm">{org.period}</span>
                  </span>
                </span>
              </button>
            </ScrollReveal>
          ))}
        </div>
      </Section>

      {/* Hidden entirely until there's something to show */}
      {certificates.length > 0 && (
        <Section id="certificates" title="Certificates">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 md:gap-x-8 gap-y-9 md:gap-y-12">
            {certs.visible.map((cert) => {
              const file = cert.image_url;
              const isPdf = !!file?.toLowerCase().endsWith(".pdf");
              const picture = isPdf ? cert.thumbnail_url : file; // pre-rendered at upload time, nothing to render while scrolling
              return (
                <ScrollReveal key={cert.id} variant="scale-in" once>
                  <button
                    type="button"
                    disabled={!file}
                    onClick={() => isPdf ? setPreviewCert({ label: cert.title, url: file! }) : setLightbox(file)}
                    aria-label={`Open ${cert.title}`}
                    className={`${TILE} aspect-[3/2] !rounded-2xl disabled:cursor-default`}
                  >
                    {picture ? (
                      <img src={picture} alt="" loading="lazy" decoding="async" className={`${ZOOM} object-top`} />
                    ) : file ? (
                      <PdfThumbnail url={file} className="w-full h-full" fallbackClassName="bg-yellow" iconClassName="text-ink/40" />
                    ) : (
                      <span className="absolute inset-0 bg-yellow flex items-center justify-center"><Award size={48} strokeWidth={1.2} className="text-ink/40" /></span>
                    )}
                  </button>
                  <h3 className="font-display font-bold text-ink md:text-lg leading-tight mt-3 md:mt-4 text-balance break-words">{cert.title}</h3>
                  <p className="font-body text-muted text-sm mt-1">
                    {cert.issuer}
                    {cert.issue_date && `, ${new Date(cert.issue_date).toLocaleDateString("en-US", { year: "numeric", month: "short" })}`}
                  </p>
                  {cert.credential_url && (
                    <a href={cert.credential_url} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 font-body font-semibold text-sm text-ink underline underline-offset-4 decoration-ink/30 hover:decoration-ink">
                      View credential
                    </a>
                  )}
                </ScrollReveal>
              );
            })}
          </div>
          <Pagination page={certs.page} pageCount={certs.pageCount} onChange={certs.setPage} scrollTargetId="certificates" />
        </Section>
      )}

      <AnimatePresence>
        {activeOrg && (
          <Modal
            title={activeOrg.name}
            lead={<>{activeOrg.role}<span className="block mt-0.5">{activeOrg.period}</span></>}
            tile={(
              <span className={`card-surface ${activeOrg.color_class} ${activeOrg.text_color_class} w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden`}>
                {activeOrg.logo_url
                  ? <img src={activeOrg.logo_url} alt="" className="w-full h-full object-contain" />
                  : activeOrg.icon ? <SkillIcon icon={activeOrg.icon} className="w-7 h-7" /> : <Users size={28} strokeWidth={1.75} />}
              </span>
            )}
            onClose={() => setActiveOrg(null)}
          >
            {activeOrg.description && <p className="font-body text-ink/80 leading-relaxed whitespace-pre-line">{activeOrg.description}</p>}
            {activeOrg.images.length > 0 && <Photos urls={activeOrg.images} alt={activeOrg.name} onOpen={setLightbox} />}
          </Modal>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {lightbox && <Lightbox src={lightbox} alt="" onClose={() => setLightbox(null)} />}
      </AnimatePresence>
      <PdfPreviewModal link={previewCert} onClose={() => setPreviewCert(null)} />
    </main>
  );
}

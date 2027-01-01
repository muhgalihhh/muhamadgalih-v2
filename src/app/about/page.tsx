import type { Metadata } from "next";
import { getPublicExperiences, getPublicCertificates, getPublicOrganizations, getPublicEducation, getPublicCategories, getProfile } from "@/lib/data/portfolio";
import AboutContent from "./AboutContent";

export const metadata: Metadata = {
  title: "About",
  description: "Full-Stack Engineer, UI/UX Designer, Illustrator, and Data Scientist based in Indonesia.",
};

export default async function AboutPage() {
  const [experiences, certificates, organizations, education, categories, profile] = await Promise.all([
    getPublicExperiences(),
    getPublicCertificates(),
    getPublicOrganizations(),
    getPublicEducation(),
    getPublicCategories(),
    getProfile(),
  ]);
  return (
    <AboutContent
      dbExperiences={experiences}
      dbCertificates={certificates}
      dbOrganizations={organizations}
      dbEducation={education}
      dbCategories={categories}
      name={profile?.name || undefined}
      alias={profile?.alias ?? ""}
    />
  );
}

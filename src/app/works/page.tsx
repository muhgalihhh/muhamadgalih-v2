import type { Metadata } from "next";
import { getPublicProjects, getPublicGalleryItems, getPublicCategories } from "@/lib/data/portfolio";
import WorksContent from "./WorksContent";

export const metadata: Metadata = {
  title: "Works",
  description: "Portfolio of software, data science, UI/UX, and illustration projects by Muhamad Galih.",
};

// The tab is in the address: rendering per visit puts the right one in the HTML
export const dynamic = "force-dynamic";

export default async function WorksPage() {
  const [projects, galleryItems, categories] = await Promise.all([
    getPublicProjects(),
    getPublicGalleryItems(),
    getPublicCategories(),
  ]);
  return (
    <WorksContent
      dbProjects={projects}
      galleryItems={galleryItems}
      categories={categories}
    />
  );
}

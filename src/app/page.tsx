import Flight from "@/components/animations/Flight";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Technologies from "@/components/sections/Technologies";
import Works from "@/components/sections/Works";
import TestimonialsSection from "@/components/sections/Testimonials";
import { getPublicProjects, getPublicSkills, getProfile, getPublicCategories } from "@/lib/data/portfolio";
import { getApprovedTestimonials, getOwnTestimonial } from "@/app/actions/testimonials";

export default async function Home() {
  const [projects, skills, profile, testimonials, ownTestimonial, categories] = await Promise.all([
    getPublicProjects(),
    getPublicSkills(),
    getProfile(),
    getApprovedTestimonials(),
    getOwnTestimonial(),
    getPublicCategories(),
  ]);

  return (
    <main>
      <Hero profile={profile} />
      <About profile={profile} projectsCount={projects.length} />
      <Flight />
      <Works dbProjects={projects} categories={categories} />
      <Flight back />
      <Technologies skills={skills} />
      <TestimonialsSection testimonials={testimonials} ownTestimonial={ownTestimonial} />
    </main>
  );
}

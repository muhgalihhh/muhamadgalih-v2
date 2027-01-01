import Link from "next/link";
import AnimatedText from "@/components/animations/AnimatedText";
import ScrollReveal from "@/components/animations/ScrollReveal";

/** The invitation in the footer's sky */
export default function Contact({ email }: { email: string }) {
  return (
    <div className="max-w-[44rem] mb-14 md:mb-20">
      <AnimatedText as="h2" text="Let's create something cool" className="font-display font-extrabold text-[clamp(2.4rem,6vw,5rem)] leading-[1.02] text-balance" />
      <ScrollReveal once>
        <p className="font-body text-base md:text-lg leading-relaxed mt-5 max-w-[34rem]">
          Have a project in mind, want to collaborate, or just want to say hi? My inbox is always open.
        </p>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4 mt-7">
          <Link href="/contact" className="bg-yellow text-navy font-body font-semibold px-7 py-3.5 rounded-full hover:-translate-y-0.5 active:translate-y-0 transition-transform">
            Send a message
          </Link>
          <a href={`mailto:${email}`} className="font-body font-semibold md:text-lg underline underline-offset-4 decoration-ink/30 hover:decoration-ink break-all">{email}</a>
        </div>
      </ScrollReveal>
    </div>
  );
}

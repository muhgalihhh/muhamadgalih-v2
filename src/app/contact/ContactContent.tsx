"use client";

import { useState, useTransition } from "react";
import { sendContactMessage } from "@/app/actions/contact";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Clock, Briefcase, Loader2, Send, CheckCircle } from "lucide-react";
import ScrollReveal from "@/components/animations/ScrollReveal";
import PageHeader from "@/components/ui/PageHeader";
import SpotifyCard from "@/components/ui/SpotifyCard";
import { getSocials } from "@/lib/socials";
import type { Profile } from "@/types/portfolio";

type FormState = "idle" | "loading" | "success" | "error";

const INPUT = "w-full rounded-xl border border-ink/20 px-4 py-3 font-body text-base text-ink bg-cream outline-none transition-shadow focus:border-violet focus:ring-3 focus:ring-violet/25 placeholder:text-muted/70";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block font-body font-semibold text-ink text-sm mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export default function ContactContent({ profile }: { profile?: Profile | null }) {
  const email = profile?.email || "galihslank79@gmail.com";
  const socials = getSocials(profile ?? null).filter((s) => s.href !== "#");
  const facts = [
    { Icon: MapPin, text: profile?.location || "Indonesia" },
    { Icon: Clock, text: "WIB (UTC+7), usually responds within 24h" },
    { Icon: Briefcase, text: "Open for freelance and full-time opportunities" },
  ];

  const [formState, setFormState] = useState<FormState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [fields, setFields] = useState({ name: "", email: "", subject: "", message: "" });
  const [isPending, startTransition] = useTransition();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFields((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormState("loading");
    setErrorMsg("");
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await sendContactMessage(fd);
      if (res.ok) {
        setFormState("success");
      } else {
        setErrorMsg(res.error ?? "Something went wrong.");
        setFormState("error");
      }
    });
  };

  return (
    <main>
      <PageHeader title="Got something in mind?" pose="contact">
        <p>
          Full product, a quick illustration, or just a question about tech, all of it lands in the same inbox and I read every message myself.
        </p>
      </PageHeader>

      <section className="pt-8 md:pt-10 pb-20 md:pb-28">
        <div className="max-w-7xl mx-auto px-6 md:px-12 grid lg:grid-cols-[6fr_5fr] gap-x-20 gap-y-16 items-start">
          <AnimatePresence mode="wait">
            {formState === "success" ? (
              <motion.div
                key="success"
                role="status"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-mint rounded-2xl p-8 md:p-10 text-ink"
              >
                <CheckCircle size={48} className="mb-4" strokeWidth={1.5} />
                <h2 className="font-display font-extrabold text-3xl mb-2">Message sent!</h2>
                <p className="font-body text-ink/80">I&apos;ll get back to you as soon as possible. Thanks for reaching out!</p>
                <button
                  type="button"
                  onClick={() => { setFormState("idle"); setErrorMsg(""); setFields({ name: "", email: "", subject: "", message: "" }); }}
                  className="mt-6 bg-navy text-cream font-body font-semibold px-6 py-3 rounded-full hover:opacity-90 active:scale-[0.97] transition"
                >
                  Send another
                </button>
              </motion.div>
            ) : (
              <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <Field label="Name">
                    <input name="name" autoComplete="name" value={fields.name} onChange={handleChange} required placeholder="Your name" className={INPUT} />
                  </Field>
                  <Field label="Email">
                    <input name="email" type="email" autoComplete="email" value={fields.email} onChange={handleChange} required placeholder="your@email.com" className={INPUT} />
                  </Field>
                </div>
                <Field label="Subject">
                  <input name="subject" value={fields.subject} onChange={handleChange} required placeholder="What's this about?" className={INPUT} />
                </Field>
                <Field label="Message">
                  <textarea name="message" value={fields.message} onChange={handleChange} required rows={6} placeholder="Tell me about your project or idea..." className={`${INPUT} resize-y`} />
                </Field>

                {formState === "error" && (
                  <p role="alert" className="font-body text-sm text-red-700 bg-red-50 rounded-xl px-4 py-3">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={isPending}
                  className="self-start bg-navy text-cream border border-cream/25 font-body font-semibold px-7 py-3.5 rounded-full hover:opacity-90 active:scale-[0.97] transition flex items-center gap-2 disabled:opacity-60"
                >
                  {isPending ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : <><Send size={16} /> Send message</>}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <ScrollReveal once>
            <a
              href={`mailto:${email}`}
              className="font-display font-bold text-ink text-xl md:text-2xl underline underline-offset-4 decoration-2 decoration-ink/30 hover:decoration-ink break-words"
            >
              {email}
            </a>
            <ul className="mt-6 space-y-3 font-body text-ink/80">
              {facts.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3"><Icon size={18} className="shrink-0 text-muted" /> {text}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 mt-8 mb-10">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${s.color} cartoon-border font-body font-semibold px-4 py-2 rounded-full hover:-translate-y-0.5 active:translate-y-0 transition-transform text-sm flex items-center gap-2`}
                >
                  <s.Icon size={14} />
                  {s.label}
                </a>
              ))}
            </div>
            {profile?.spotify_embed_url && <SpotifyCard embedUrl={profile.spotify_embed_url} />}
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}

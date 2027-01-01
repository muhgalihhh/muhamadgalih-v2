"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Star, LogIn, Loader2, MessageSquareQuote, LogOut, User as UserIcon, Pencil } from "lucide-react";
import Image from "next/image";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { submitTestimonial } from "@/app/actions/testimonials";
import ScrollReveal from "@/components/animations/ScrollReveal";
import AnimatedText from "@/components/animations/AnimatedText";
import Pagination, { usePaged } from "@/components/ui/Pagination";
import Modal, { MAIN_BUTTON, QUIET_BUTTON } from "@/components/ui/Modal";
import type { Testimonial } from "@/types/portfolio";

function Avatar({
  src,
  name,
  size = 36,
  bordered = true,
}: {
  src?: string | null;
  name: string;
  size?: number;
  bordered?: boolean;
}) {
  const [errored, setErrored] = useState(false);
  const showPlaceholder = !src || errored;
  const borderClass = bordered ? "cartoon-border-sm" : "";

  if (showPlaceholder) {
    return (
      <div
        className={`rounded-full bg-violet/20 ${borderClass} flex items-center justify-center text-violet shrink-0`}
        style={{ width: size, height: size }}
        aria-label={name}
      >
        <UserIcon size={Math.round(size * 0.55)} strokeWidth={2.2} />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      className={`rounded-full object-cover ${borderClass} shrink-0`}
      onError={() => setErrored(true)}
      unoptimized
    />
  );
}

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hovered, setHovered] = useState(0);
  const star = (n: number) => <Star size={20} className={`transition-colors ${n <= (hovered || value) ? "text-yellow fill-yellow" : "text-ink/20"}`} />;

  if (!onChange) return <div role="img" aria-label={`${value} out of 5 stars`} className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <span key={n}>{star(n)}</span>)}</div>;
  return (
    <div className="flex -ml-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} onMouseEnter={() => setHovered(n)} onMouseLeave={() => setHovered(0)} aria-label={`${n} stars`} aria-pressed={n === value} className="p-1.5 cursor-pointer">
          {star(n)}
        </button>
      ))}
    </div>
  );
}

function TestimonialCard({ t, index }: { t: Testimonial; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 48, scale: 0.85 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.2, margin: "-50px 0px" }}
      transition={{
        type: "spring",
        stiffness: 240,
        damping: 13,
        mass: 0.9,
        delay: index * 0.08,
      }}
      whileHover={{ y: -4, transition: { type: "spring", stiffness: 350, damping: 14 } }}
      className="cartoon-border bg-cream rounded-2xl p-6 flex flex-col gap-4 h-full"
    >
      <StarRating value={t.rating} />
      <p className="font-body text-ink/80 text-sm leading-relaxed flex-1">
        &ldquo;{t.content}&rdquo;
      </p>
      <div className="flex items-center gap-3 pt-4 border-t border-ink/12">
        <Avatar src={t.author_avatar} name={t.author_name} size={36} />
        <div>
          <p className="font-body font-semibold text-ink text-sm">{t.author_name}</p>
          {(t.author_role || t.author_company) && (
            <p className="font-body text-muted text-xs">
              {[t.author_role, t.author_company].filter(Boolean).join(" @ ")}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const LABEL = "flex flex-col gap-1.5 font-body font-semibold text-ink text-sm";
const INPUT = "cartoon-border rounded-xl px-4 py-3 font-normal text-base text-ink bg-cream outline-none focus:ring-2 focus:ring-violet/50 placeholder:text-muted/60";

type ModalState = "closed" | "form" | "success" | "pending";

export default function TestimonialsSection({
  testimonials,
  ownTestimonial,
}: {
  testimonials: Testimonial[];
  ownTestimonial: Testimonial | null;
}) {
  const router = useRouter();
  const [modalState, setModalState] = useState<ModalState>(ownTestimonial ? "pending" : "closed");
  const [rating, setRating] = useState(ownTestimonial?.rating ?? 5);
  const { page, pageCount, setPage, visible } = usePaged(testimonials, 6);

  const [signingIn, setSigningIn] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState("");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const isEditing = Boolean(ownTestimonial);
  const close = () => setModalState("closed");

  // Check auth state on mount + auto-open form if returning from OAuth
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUser(user);
      if (user && !ownTestimonial) {
        const params = new URLSearchParams(window.location.search);
        if (params.get("testimonial") === "open") {
          setModalState("form");
          document.getElementById("testimonials")?.scrollIntoView({ behavior: "smooth" });
          // Clean up the URL param
          const url = new URL(window.location.href);
          url.searchParams.delete("testimonial");
          window.history.replaceState({}, "", url.toString());
        }
      }
    });
  }, [ownTestimonial]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    const supabase = createClient();
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${base}/auth/callback?next=/?testimonial=open`,
      },
    });
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setCurrentUser(null);
    setModalState("closed");
  };

  const handleAddClick = () => {
    if (ownTestimonial) { setModalState("pending"); return; }
    setModalState("form");
  };

  const handleEditClick = () => {
    if (ownTestimonial) setRating(ownTestimonial.rating);
    setModalState("form");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const fd = new FormData(e.currentTarget);
    fd.set("rating", String(rating));
    startTransition(async () => {
      const res = await submitTestimonial(fd);
      if (res.ok) {
        setModalState("success");
        router.refresh();
      } else {
        setErrorMsg(res.error ?? "Something went wrong.");
      }
    });
  };

  return (
    <section id="testimonials" className="py-20 md:py-28 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <AnimatedText as="h2"
              text="What people say"
              className="font-display font-extrabold text-ink text-[clamp(1.6rem,4.5vw,3.5rem)] leading-tight mb-3"
              staggerDelay={0.03}
            />
            <ScrollReveal variant="fade-up" delay={0.2}>
              <p className="font-body text-muted text-base max-w-md">
                Kind words from collaborators and clients I&apos;ve had the pleasure of working with.
              </p>
            </ScrollReveal>
          </div>

          <ScrollReveal variant="fade-left" delay={0.25}>
            <div className="flex flex-col items-start md:items-end gap-2">
              <button
                onClick={handleAddClick}
                className={`${MAIN_BUTTON} shrink-0`}
              >
                {currentUser ? (
                  <Avatar
                    src={currentUser.user_metadata?.avatar_url}
                    name={currentUser.user_metadata?.full_name ?? ""}
                    size={20}
                    bordered={false}
                  />
                ) : (
                  <MessageSquareQuote size={16} />
                )}
                {ownTestimonial ? "Your testimonial" : "Leave a testimonial"}
              </button>
              {/* Signed-in indicator */}
              {currentUser && (
                <div className="flex items-center gap-2">
                  <span className="font-body text-xs text-muted">
                    Signed in as <span className="font-semibold text-ink">{currentUser.user_metadata?.full_name ?? currentUser.email}</span>
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="font-body text-xs text-muted hover:text-coral transition-colors flex items-center gap-1"
                  >
                    <LogOut size={11} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>

        {/* Grid */}
        {testimonials.length === 0 ? (
          <ScrollReveal variant="fade-up">
            <div className="text-center py-16 text-muted font-body">
              No testimonials yet. Be the first.
            </div>
          </ScrollReveal>
        ) : (
          <>
            <div key={page} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((t, i) => (
                <TestimonialCard key={t.id} t={t} index={i} />
              ))}
            </div>

            <Pagination page={page} pageCount={pageCount} onChange={setPage} scrollTargetId="testimonials" />
          </>
        )}
      </div>

      <AnimatePresence>
        {modalState === "success" && (
          <Modal
            title={isEditing ? "Saved" : "Thank you!"}
            lead={isEditing ? "I'll review your changes before they go live again." : "I'll read it first, then it goes live here."}
            onClose={close}
          >
            <button type="button" onClick={close} className={`${MAIN_BUTTON} self-start`}>Done</button>
          </Modal>
        )}

        {modalState === "pending" && ownTestimonial && (
          <Modal
            title="Your testimonial"
            lead={ownTestimonial.approved ? "Live on the page." : "Waiting for review. It appears once approved."}
            onClose={close}
          >
            <StarRating value={ownTestimonial.rating} />
            <p className="font-body text-ink/85 text-lg leading-relaxed">&ldquo;{ownTestimonial.content}&rdquo;</p>
            <button type="button" onClick={handleEditClick} className={`${MAIN_BUTTON} self-start`}><Pencil size={14} /> Edit</button>
          </Modal>
        )}

        {modalState === "form" && (
          <Modal
            title={isEditing ? "Edit your testimonial" : "Leave a testimonial"}
            lead={isEditing && ownTestimonial?.approved ? "It is live now. Saving hides it until I've reviewed the changes." : "I read every one before it goes live."}
            onClose={close}
          >
            {!currentUser ? (
              <>
                <p className="font-body text-ink/80 leading-relaxed">Sign in first, so your words carry your own name. Your name and photo come from your Google account.</p>
                <button type="button" onClick={handleGoogleSignIn} disabled={signingIn} className={`${MAIN_BUTTON} self-start`}>
                  {signingIn ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
                  {signingIn ? "Redirecting..." : "Continue with Google"}
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <Avatar src={currentUser.user_metadata?.avatar_url} name={currentUser.user_metadata?.full_name ?? ""} size={40} />
                  <p className="font-body text-sm text-muted min-w-0">
                    <span className="block font-semibold text-ink text-base truncate">{currentUser.user_metadata?.full_name ?? currentUser.email}</span>
                    Signed in with Google
                  </p>
                </div>
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div role="group" aria-label="Rating"><StarRating value={rating} onChange={setRating} /></div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className={LABEL}>Your role
                      <input name="author_role" defaultValue={ownTestimonial?.author_role ?? ""} placeholder="CTO" className={INPUT} />
                    </label>
                    <label className={LABEL}>Company
                      <input name="author_company" defaultValue={ownTestimonial?.author_company ?? ""} placeholder="Acme Inc." className={INPUT} />
                    </label>
                  </div>
                  <label className={LABEL}>Message
                    <textarea name="content" required rows={4} defaultValue={ownTestimonial?.content ?? ""} placeholder="What was it like to work together?" className={`${INPUT} resize-none`} />
                  </label>
                  {errorMsg && <p role="alert" className="font-body text-sm text-ink bg-coral/15 rounded-xl px-4 py-3">{errorMsg}</p>}
                  <div className="flex flex-wrap gap-2.5">
                    <button type="submit" disabled={isPending} className={MAIN_BUTTON}>
                      {isPending && <Loader2 size={14} className="animate-spin" />}
                      {isEditing ? (isPending ? "Saving..." : "Save changes") : (isPending ? "Sending..." : "Send testimonial")}
                    </button>
                    {isEditing && <button type="button" onClick={() => setModalState("pending")} className={QUIET_BUTTON}>Cancel</button>}
                  </div>
                </form>
              </>
            )}
          </Modal>
        )}
      </AnimatePresence>
    </section>
  );
}

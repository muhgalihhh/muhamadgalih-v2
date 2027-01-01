"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { isTrack } from "@/lib/tracks";
import { slugify, uniqueSlug, parseContent, extractContentImageUrls, cleanupUrls } from "@/lib/projectContent";

// Every image URL other projects still reference — never delete those from storage.
async function projectUrlsInUse(supabase: Awaited<ReturnType<typeof createClient>>, exceptId: string): Promise<string[]> {
  const { data } = await supabase.from("projects").select("image_urls, content").neq("id", exceptId);
  return (data ?? []).flatMap((p) => [...(p.image_urls ?? []), ...extractContentImageUrls(p.content)]);
}
import { listCvs, readCvs } from "@/lib/cvs";
import type { Profile, GalleryItem, ProjectCategoryRow, ContactMessage } from "@/types/portfolio";

// ── Storage cleanup helpers ──────────────────────────────────
const STORAGE_MARKER = "/storage/v1/object/public/portfolio/";

function extractStoragePath(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const idx = url.indexOf(STORAGE_MARKER);
  if (idx === -1) return null;
  return url.slice(idx + STORAGE_MARKER.length).split("?")[0];
}

async function deleteStorageFiles(urls: (string | null | undefined)[]) {
  const paths = urls
    .map(extractStoragePath)
    .filter((p): p is string => !!p);
  if (paths.length === 0) return;
  try {
    const supabase = await createClient();
    await supabase.storage.from("portfolio").remove(paths);
  } catch {
    // Storage cleanup is best-effort — never fail the main operation
  }
}

// ── Auth ─────────────────────────────────────────────────────
export async function signIn(email: string, password: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/admin");
}

// ── Skills ───────────────────────────────────────────────────
export async function getAdminSkills() {
  const supabase = await createClient();
  const { data } = await supabase.from("skills").select("*").order("order_index");
  return data ?? [];
}

export async function createSkill(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("skills").insert({
    name:        formData.get("name") as string,
    category:    formData.get("category") as string,
    color_class: formData.get("color_class") as string,
    icon:        formData.get("icon") as string,
  });
  revalidatePath("/admin/(dashboard)/skills");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateSkill(id: string, formData: FormData) {
  const supabase = await createClient();
  const newIcon = formData.get("icon") as string;

  const { data: old } = await supabase.from("skills").select("icon").eq("id", id).single();

  const { error } = await supabase.from("skills").update({
    name:        formData.get("name") as string,
    category:    formData.get("category") as string,
    color_class: formData.get("color_class") as string,
    icon:        newIcon,
  }).eq("id", id);

  if (!error && old?.icon && old.icon !== newIcon) {
    await deleteStorageFiles([old.icon]);
  }
  revalidatePath("/admin/(dashboard)/skills");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteSkill(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("skills").select("icon").eq("id", id).single();
  await supabase.from("skills").delete().eq("id", id);
  if (old) await deleteStorageFiles([old.icon]);
  revalidatePath("/admin/(dashboard)/skills");
  revalidatePath("/about");
}

// ── Experiences ──────────────────────────────────────────────
export async function getAdminExperiences() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("experiences")
    .select("*")
    .order("end_date", { ascending: false, nullsFirst: true })
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("order_index");
  if (!data?.length) return [];

  const { data: linkedProjects } = await supabase
    .from("projects")
    .select("id, title, category, description, color_class, text_color_class, tech_stack, image_urls, emoji, links, experience_id")
    .not("experience_id", "is", null);

  return data.map((exp) => ({
    ...exp,
    linked_projects: (linkedProjects ?? [])
      .filter((p) => p.experience_id === exp.id)
      .map((p) => ({
        id: p.id, title: p.title, category: p.category, description: p.description,
        color_class: p.color_class, text_color_class: p.text_color_class,
        tech_stack: p.tech_stack, image_urls: p.image_urls, emoji: p.emoji, links: p.links,
      })),
  }));
}

export async function createExperience(formData: FormData) {
  const supabase = await createClient();
  const pointsRaw = formData.get("points") as string;
  const points = pointsRaw.split("\n").map((p) => p.trim()).filter(Boolean);
  const imagesRaw = (formData.get("images") as string) ?? "";
  const images = imagesRaw.split("\n").map((u) => u.trim()).filter(Boolean);
  const { error } = await supabase.from("experiences").insert({
    role:                formData.get("role") as string,
    company:             formData.get("company") as string,
    company_logo_emoji:  (formData.get("company_logo_emoji") as string) || "",
    company_logo_url:    (formData.get("company_logo_url") as string) || null,
    period:              formData.get("period") as string,
    start_date:          (formData.get("start_date") as string) || null,
    end_date:            (formData.get("end_date") as string) || null,
    color_class:         formData.get("color_class") as string,
    text_color_class:    formData.get("text_color_class") as string,
    points,
    images,
  });
  revalidatePath("/admin/(dashboard)/experience");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateExperience(id: string, formData: FormData) {
  const supabase = await createClient();
  const pointsRaw = formData.get("points") as string;
  const points = pointsRaw.split("\n").map((p) => p.trim()).filter(Boolean);
  const newLogo = (formData.get("company_logo_url") as string) || null;
  const imagesRaw = (formData.get("images") as string) ?? "";
  const images = imagesRaw.split("\n").map((u) => u.trim()).filter(Boolean);

  const { data: old } = await supabase.from("experiences").select("company_logo_url, images").eq("id", id).single();

  const { error } = await supabase.from("experiences").update({
    role:                formData.get("role") as string,
    company:             formData.get("company") as string,
    company_logo_emoji:  (formData.get("company_logo_emoji") as string) || "",
    company_logo_url:    newLogo,
    period:              formData.get("period") as string,
    start_date:          (formData.get("start_date") as string) || null,
    end_date:            (formData.get("end_date") as string) || null,
    color_class:         formData.get("color_class") as string,
    text_color_class:    formData.get("text_color_class") as string,
    points,
    images,
  }).eq("id", id);

  if (!error && old) {
    const removed: (string | null)[] = [];
    if (old.company_logo_url && old.company_logo_url !== newLogo) removed.push(old.company_logo_url);
    removed.push(...((old.images ?? []) as string[]).filter((u) => !images.includes(u)));
    await deleteStorageFiles(removed);
  }
  revalidatePath("/admin/(dashboard)/experience");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteExperience(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("experiences").select("company_logo_url, images").eq("id", id).single();
  await supabase.from("experiences").delete().eq("id", id);
  if (old) await deleteStorageFiles([old.company_logo_url, ...((old.images ?? []) as string[])]);
  revalidatePath("/admin/(dashboard)/experience");
  revalidatePath("/about");
}

// ── Education ────────────────────────────────────────────────
export async function getAdminEducation() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("education")
    .select("*")
    .order("end_date", { ascending: false, nullsFirst: true })
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("order_index");
  return data ?? [];
}

export async function createEducation(formData: FormData) {
  const supabase = await createClient();
  const pointsRaw = formData.get("points") as string;
  const points = pointsRaw.split("\n").map((p) => p.trim()).filter(Boolean);
  const { error } = await supabase.from("education").insert({
    institution:             formData.get("institution") as string,
    degree:                  formData.get("degree") as string,
    institution_logo_emoji:  (formData.get("institution_logo_emoji") as string) || "",
    institution_logo_url:    (formData.get("institution_logo_url") as string) || null,
    period:                  formData.get("period") as string,
    start_date:              (formData.get("start_date") as string) || null,
    end_date:                (formData.get("end_date") as string) || null,
    gpa:                     (formData.get("gpa") as string) || null,
    color_class:             formData.get("color_class") as string,
    text_color_class:        formData.get("text_color_class") as string,
    points,
  });
  revalidatePath("/admin/(dashboard)/education");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateEducation(id: string, formData: FormData) {
  const supabase = await createClient();
  const pointsRaw = formData.get("points") as string;
  const points = pointsRaw.split("\n").map((p) => p.trim()).filter(Boolean);
  const newLogo = (formData.get("institution_logo_url") as string) || null;

  const { data: old } = await supabase.from("education").select("institution_logo_url").eq("id", id).single();

  const { error } = await supabase.from("education").update({
    institution:             formData.get("institution") as string,
    degree:                  formData.get("degree") as string,
    institution_logo_emoji:  (formData.get("institution_logo_emoji") as string) || "",
    institution_logo_url:    newLogo,
    period:                  formData.get("period") as string,
    start_date:              (formData.get("start_date") as string) || null,
    end_date:                (formData.get("end_date") as string) || null,
    gpa:                     (formData.get("gpa") as string) || null,
    color_class:             formData.get("color_class") as string,
    text_color_class:        formData.get("text_color_class") as string,
    points,
  }).eq("id", id);

  if (!error && old?.institution_logo_url && old.institution_logo_url !== newLogo) {
    await deleteStorageFiles([old.institution_logo_url]);
  }
  revalidatePath("/admin/(dashboard)/education");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteEducation(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("education").select("institution_logo_url").eq("id", id).single();
  await supabase.from("education").delete().eq("id", id);
  if (old) await deleteStorageFiles([old.institution_logo_url]);
  revalidatePath("/admin/(dashboard)/education");
  revalidatePath("/about");
}

// ── Organizations ────────────────────────────────────────────
export async function getAdminOrganizations() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("*")
    .order("end_date", { ascending: false, nullsFirst: true })
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("order_index");
  return data ?? [];
}

export async function createOrganization(formData: FormData) {
  const supabase = await createClient();
  const imagesRaw = (formData.get("images") as string) ?? "";
  const images = imagesRaw.split("\n").map((u) => u.trim()).filter(Boolean);
  const { error } = await supabase.from("organizations").insert({
    name:             formData.get("name") as string,
    role:             formData.get("role") as string,
    period:           formData.get("period") as string,
    start_date:       (formData.get("start_date") as string) || null,
    end_date:         (formData.get("end_date") as string) || null,
    description:      (formData.get("description") as string) || "",
    images,
    icon:             (formData.get("icon") as string) || "",
    logo_url:         (formData.get("logo_url") as string) || null,
    color_class:      formData.get("color_class") as string,
    text_color_class: formData.get("text_color_class") as string,
    order_index:      Number(formData.get("order_index") ?? 0) || 0,
  });
  revalidatePath("/admin/(dashboard)/organizations");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateOrganization(id: string, formData: FormData) {
  const supabase = await createClient();
  const newLogo = (formData.get("logo_url") as string) || null;
  const imagesRaw = (formData.get("images") as string) ?? "";
  const images = imagesRaw.split("\n").map((u) => u.trim()).filter(Boolean);

  const { data: old } = await supabase.from("organizations").select("logo_url, images").eq("id", id).single();

  const { error } = await supabase.from("organizations").update({
    name:             formData.get("name") as string,
    role:             formData.get("role") as string,
    period:           formData.get("period") as string,
    start_date:       (formData.get("start_date") as string) || null,
    end_date:         (formData.get("end_date") as string) || null,
    description:      (formData.get("description") as string) || "",
    images,
    icon:             (formData.get("icon") as string) || "",
    logo_url:         newLogo,
    color_class:      formData.get("color_class") as string,
    text_color_class: formData.get("text_color_class") as string,
    order_index:      Number(formData.get("order_index") ?? 0) || 0,
  }).eq("id", id);

  if (!error && old) {
    const removed: (string | null)[] = [];
    if (old.logo_url && old.logo_url !== newLogo) removed.push(old.logo_url);
    removed.push(...((old.images ?? []) as string[]).filter((u) => !images.includes(u)));
    await deleteStorageFiles(removed);
  }
  revalidatePath("/admin/(dashboard)/organizations");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteOrganization(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("organizations").select("logo_url, images").eq("id", id).single();
  await supabase.from("organizations").delete().eq("id", id);
  if (old) await deleteStorageFiles([old.logo_url, ...((old.images ?? []) as string[])]);
  revalidatePath("/admin/(dashboard)/organizations");
  revalidatePath("/about");
}

// ── Projects ─────────────────────────────────────────────────
function parseProjectLinks(raw: string): { label: string; url: string }[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, url] = line.split("|").map((s) => s.trim());
      return { label: label || "Link", url: url || "" };
    })
    .filter((l) => l.url);
}

export async function getAdminProjects() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .order("project_date", { ascending: false, nullsFirst: false })
    .order("order_index");
  return data ?? [];
}

export async function createProject(formData: FormData) {
  const supabase = await createClient();
  const techRaw = formData.get("tech_stack") as string;
  const tech_stack = techRaw.split(",").map((t) => t.trim()).filter(Boolean);
  const imageRaw = formData.get("image_urls") as string;
  const image_urls = imageRaw.split("\n").map((u) => u.trim()).filter(Boolean);
  const parsed = parseContent(formData.get("content"));
  if (!parsed.ok) return { error: "Content tidak valid — coba simpan ulang." };

  const title = formData.get("title") as string;
  const { data: taken } = await supabase.from("projects").select("slug");
  const slug = uniqueSlug(
    slugify((formData.get("slug") as string) || title),
    (taken ?? []).map((r) => r.slug),
  );

  const { error } = await supabase.from("projects").insert({
    title,
    slug,
    category:         formData.get("category") as string,
    description:      formData.get("description") as string,
    content:          parsed.content,
    emoji:            formData.get("emoji") as string,
    color_class:      formData.get("color_class") as string,
    text_color_class: formData.get("text_color_class") as string,
    links:            parseProjectLinks(formData.get("links") as string),
    project_date:     (formData.get("project_date") as string) || null,
    published:        formData.get("published") === "true",
    featured:         formData.get("featured") === "true",
    experience_id:    (formData.get("experience_id") as string) || null,
    tech_stack,
    image_urls,
  });
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works", "layout");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateProject(id: string, formData: FormData) {
  const supabase = await createClient();
  const techRaw = formData.get("tech_stack") as string;
  const tech_stack = techRaw.split(",").map((t) => t.trim()).filter(Boolean);
  const imageRaw = formData.get("image_urls") as string;
  const image_urls = imageRaw.split("\n").map((u) => u.trim()).filter(Boolean);
  const newEmoji = formData.get("emoji") as string;
  const parsed = parseContent(formData.get("content"));
  if (!parsed.ok) return { error: "Content tidak valid — coba simpan ulang." };

  const { data: old } = await supabase.from("projects").select("image_urls, emoji, content, slug").eq("id", id).single();

  const title = formData.get("title") as string;
  let slug = slugify((formData.get("slug") as string) || old?.slug || title);
  if (slug !== old?.slug) {
    const { data: taken } = await supabase.from("projects").select("slug").neq("id", id);
    slug = uniqueSlug(slug, (taken ?? []).map((r) => r.slug));
  }

  const { error } = await supabase.from("projects").update({
    title,
    slug,
    category:         formData.get("category") as string,
    description:      formData.get("description") as string,
    content:          parsed.content,
    emoji:            newEmoji,
    color_class:      formData.get("color_class") as string,
    text_color_class: formData.get("text_color_class") as string,
    links:            parseProjectLinks(formData.get("links") as string),
    project_date:     (formData.get("project_date") as string) || null,
    published:        formData.get("published") === "true",
    featured:         formData.get("featured") === "true",
    experience_id:    (formData.get("experience_id") as string) || null,
    tech_stack,
    image_urls,
  }).eq("id", id);

  if (!error && old) {
    const removed: (string | null)[] = cleanupUrls(
      { imageUrls: old.image_urls ?? [], content: old.content },
      { imageUrls: image_urls, content: parsed.content },
      await projectUrlsInUse(supabase, id),
    );
    if (old.emoji && old.emoji !== newEmoji) removed.push(old.emoji);
    await deleteStorageFiles(removed);
  }
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works", "layout");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteProject(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("projects").select("image_urls, emoji, content").eq("id", id).single();
  await supabase.from("projects").delete().eq("id", id);
  if (old) {
    const removed = cleanupUrls(
      { imageUrls: old.image_urls ?? [], content: old.content },
      { imageUrls: [], content: null },
      await projectUrlsInUse(supabase, id),
    );
    await deleteStorageFiles([...removed, old.emoji]);
  }
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works", "layout");
  revalidatePath("/about");
}

// ── Certificates ─────────────────────────────────────────────
export async function getAdminCertificates() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("certificates")
    .select("*")
    .order("issue_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function createCertificate(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("certificates").insert({
    title:          formData.get("title") as string,
    issuer:         formData.get("issuer") as string,
    issue_date:     (formData.get("issue_date") as string) || null,
    credential_url: (formData.get("credential_url") as string) || null,
    image_url:      (formData.get("image_url") as string) || null,
    thumbnail_url:  (formData.get("thumbnail_url") as string) || null,
  });
  revalidatePath("/admin/(dashboard)/certificates");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateCertificate(id: string, formData: FormData) {
  const supabase = await createClient();
  const newImg = (formData.get("image_url") as string) || null;
  const newThumb = (formData.get("thumbnail_url") as string) || null;

  const { data: old } = await supabase.from("certificates").select("image_url, thumbnail_url").eq("id", id).single();

  const { error } = await supabase.from("certificates").update({
    title:          formData.get("title") as string,
    issuer:         formData.get("issuer") as string,
    issue_date:     (formData.get("issue_date") as string) || null,
    credential_url: (formData.get("credential_url") as string) || null,
    image_url:      newImg,
    thumbnail_url:  newThumb,
  }).eq("id", id);

  if (!error && old) {
    await deleteStorageFiles([
      old.image_url !== newImg ? old.image_url : null,
      old.thumbnail_url !== newThumb ? old.thumbnail_url : null,
    ]);
  }
  revalidatePath("/admin/(dashboard)/certificates");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteCertificate(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("certificates").select("image_url, thumbnail_url").eq("id", id).single();
  await supabase.from("certificates").delete().eq("id", id);
  if (old) await deleteStorageFiles([old.image_url, old.thumbnail_url]);
  revalidatePath("/admin/(dashboard)/certificates");
  revalidatePath("/about");
}

// ── Profile ──────────────────────────────────────────────────
export async function getAdminProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profile").select("*").single();
  return (data as Profile) ?? null;
}

export async function updateProfile(id: string, formData: FormData) {
  const supabase = await createClient();
  const newAvatar       = (formData.get("avatar_url") as string) || null;
  const newIllustration = (formData.get("illustration_url") as string) || null;
  const newMusic        = (formData.get("music_url") as string) || null;
  const cvs             = readCvs(formData.get("cvs") as string);
  if (typeof cvs === "string") return { error: cvs };

  const heroRolesRaw = (formData.get("hero_roles") as string) || "";
  const hero_roles = heroRolesRaw.split("\n").map((r) => r.trim()).filter(Boolean);

  const { data: old } = await supabase
    .from("profile")
    .select("avatar_url, illustration_url, music_url, cv_url, cvs")
    .eq("id", id)
    .single();

  const { error } = await supabase.from("profile").update({
    name:               formData.get("name") as string,
    alias:              formData.get("alias") as string,
    email:              formData.get("email") as string,
    phone:              (formData.get("phone") as string) || null,
    location:           formData.get("location") as string,
    availability:       formData.get("availability") === "true",
    bio:                formData.get("bio") as string,
    github_url:         formData.get("github_url") as string,
    dribbble_url:       formData.get("dribbble_url") as string,
    linkedin_url:       formData.get("linkedin_url") as string,
    instagram_url:      formData.get("instagram_url") as string,
    music_url:          newMusic,
    spotify_embed_url:  (formData.get("spotify_embed_url") as string) || null,
    tagline:            (formData.get("tagline") as string) || null,
    avatar_url:         newAvatar,
    illustration_url:   newIllustration,
    cv_url:             cvs[0]?.url ?? null,
    cvs,
    hero_roles:         hero_roles.length > 0 ? hero_roles : ["Full-Stack Engineering", "UI/UX Design", "Illustration & Art", "Data Science & Analysis"],
    years_experience:   parseInt((formData.get("years_experience") as string) || "0", 10),
    clients_count:      parseInt((formData.get("clients_count") as string) || "0", 10),
    coffee_label:       (formData.get("coffee_label") as string) || "∞",
  }).eq("id", id);

  if (!error && old) {
    const removed: (string | null)[] = [];
    if (old.avatar_url       && old.avatar_url       !== newAvatar)       removed.push(old.avatar_url);
    if (old.illustration_url && old.illustration_url !== newIllustration) removed.push(old.illustration_url);
    if (old.music_url        && old.music_url        !== newMusic)        removed.push(old.music_url);
    removed.push(...listCvs(old).map((cv) => cv.url).filter((url) => !cvs.some((cv) => cv.url === url)));
    await deleteStorageFiles(removed);
  }
  revalidatePath("/admin/(dashboard)/contact");
  revalidatePath("/contact");
  revalidatePath("/");
  if (error) return { error: error.message };
  return { ok: true };
}

// ── Gallery ───────────────────────────────────────────────────
export async function getAdminGalleryItems(): Promise<GalleryItem[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("gallery_items").select("*").order("sort_order").order("created_at", { ascending: false });
  return (data as GalleryItem[]) ?? [];
}

export async function createGalleryItem(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("gallery_items").insert({
    title:       (formData.get("title") as string) || "",
    description: (formData.get("description") as string) || "",
    category:    (formData.get("category") as string) || "illustration",
    image_urls:  (formData.get("image_urls") as string).split("\n").map((u) => u.trim()).filter(Boolean),
    sort_order:  parseInt((formData.get("sort_order") as string) || "0", 10),
    published:   formData.get("published") === "true",
  });
  revalidatePath("/admin/(dashboard)/gallery");
  revalidatePath("/works");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateGalleryItem(id: string, formData: FormData) {
  const supabase = await createClient();
  const newImageUrls = (formData.get("image_urls") as string).split("\n").map((u) => u.trim()).filter(Boolean);

  const { data: old } = await supabase.from("gallery_items").select("image_urls").eq("id", id).single();

  const { error } = await supabase.from("gallery_items").update({
    title:       (formData.get("title") as string) || "",
    description: (formData.get("description") as string) || "",
    category:    (formData.get("category") as string) || "illustration",
    image_urls:  newImageUrls,
    sort_order:  parseInt((formData.get("sort_order") as string) || "0", 10),
    published:   formData.get("published") === "true",
  }).eq("id", id);

  if (!error && old?.image_urls) {
    const removed = (old.image_urls as string[]).filter((u) => !newImageUrls.includes(u));
    if (removed.length) await deleteStorageFiles(removed);
  }
  revalidatePath("/admin/(dashboard)/gallery");
  revalidatePath("/works");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteGalleryItem(id: string) {
  const supabase = await createClient();
  const { data: old } = await supabase.from("gallery_items").select("image_urls").eq("id", id).single();
  await supabase.from("gallery_items").delete().eq("id", id);
  if (old?.image_urls?.length) await deleteStorageFiles(old.image_urls as string[]);
  revalidatePath("/admin/(dashboard)/gallery");
  revalidatePath("/works");
}

// ── Project categories ────────────────────────────────────────
export async function getAdminCategories(): Promise<ProjectCategoryRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("project_categories").select("*").order("order_index");
  return (data ?? []) as ProjectCategoryRow[];
}

export async function createCategory(formData: FormData) {
  const supabase = await createClient();
  const label = (formData.get("label") as string).trim();
  const slug  = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const { data: last } = await supabase.from("project_categories").select("order_index").order("order_index", { ascending: false }).limit(1).single();
  const order_index = last ? (last.order_index as number) + 1 : 0;
  const { error } = await supabase.from("project_categories").insert({ slug, label, order_index });
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updateCategory(id: string, label: string) {
  const supabase = await createClient();
  const trimmed = label.trim();
  if (!trimmed) return { error: "Label can't be empty" };
  const { error } = await supabase.from("project_categories").update({ label: trimmed }).eq("id", id);
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function setCategoryTrack(id: string, track: string) {
  if (!isTrack(track)) return { error: "Track tidak dikenal." };
  const supabase = await createClient();
  const { error } = await supabase.from("project_categories").update({ track }).eq("id", id);
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works", "layout");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function setProjectFeatured(id: string, featured: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("projects").update({ featured }).eq("id", id);
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works", "layout");
  revalidatePath("/about");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function setCategoryShowInGallery(id: string, show: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("project_categories").update({ show_in_gallery: show }).eq("id", id);
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works");
  if (error) return { error: error.message };
  return { ok: true };
}

export async function deleteCategory(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("project_categories").delete().eq("id", id);
  revalidatePath("/admin/(dashboard)/works");
  revalidatePath("/works");
  if (error) return { error: error.message };
  return { ok: true };
}

// ── File upload (storage) ─────────────────────────────────────
export async function uploadFile(formData: FormData): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient();
  const file = formData.get("file") as File;
  const folder = (formData.get("folder") as string) || "misc";
  if (!file || file.size === 0) return { error: "No file provided" };

  // Convert raster images to WebP for smaller, smoother delivery.
  // Skip SVG (vector) and GIF (may be animated) — keep them as-is.
  const convertible =
    file.type.startsWith("image/") &&
    !["image/svg+xml", "image/gif"].includes(file.type);

  let body: Blob | File = file;
  let ext = file.name.split(".").pop();
  let contentType = file.type || undefined;

  if (convertible) {
    // Loaded here, not at module top: a native-module problem should only break
    // uploads, never sign-in or the other admin actions in this file.
    const sharp = (await import("sharp")).default;
    const buf = Buffer.from(await file.arrayBuffer());
    const webp = await sharp(buf)
      .rotate()
      // Cap huge photos — most screens never need more than ~2000px.
      // Shrinks output a lot and makes WebP encoding much faster.
      .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 3 })
      .toBuffer();
    // Wrap in a Blob — passing a raw Node Buffer corrupts the binary
    // (bytes get UTF-8 mangled) when uploaded via the Server Action.
    body = new Blob([new Uint8Array(webp)], { type: "image/webp" });
    ext = "webp";
    contentType = "image/webp";
  }

  const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await supabase.storage.from("portfolio").upload(path, body, {
    upsert: false,
    contentType,
  });
  if (error) return { error: error.message };
  const { data: { publicUrl } } = supabase.storage.from("portfolio").getPublicUrl(path);
  return { url: publicUrl };
}

// ── Contact messages (inbox) ──────────────────────────────────
export async function getContactMessages(): Promise<ContactMessage[]> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function markMessageRead(id: string) {
  const supabase = createServiceClient();
  await supabase.from("contact_messages").update({ read: true }).eq("id", id);
  revalidatePath("/admin/messages");
}

export async function deleteMessage(id: string) {
  const supabase = createServiceClient();
  await supabase.from("contact_messages").delete().eq("id", id);
  revalidatePath("/admin/messages");
}

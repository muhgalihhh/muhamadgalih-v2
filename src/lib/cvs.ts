import { isTrack, type Track } from "./tracks.ts";

/** One CV to download. `track` picks its icon and its description */
export type Cv = { label: string; url: string; track: Track | null };

/** What the admin form sends; a string is what is wrong with it */
export function readCvs(json: string): Cv[] | string {
  let rows: unknown;
  try { rows = JSON.parse(json); } catch { rows = null; }
  if (!Array.isArray(rows)) return "Daftar CV tidak terbaca. Muat ulang halaman lalu coba lagi.";
  const cvs = rows.map((r) => ({ label: String(r?.label ?? "").trim(), url: String(r?.url ?? "").trim(), track: isTrack(r?.track) ? r.track : null }));
  const bad = cvs.findIndex((c) => !c.label || !/^https?:\/\/./i.test(c.url));
  return bad < 0 ? cvs : `CV nomor ${bad + 1} belum lengkap: isi nama dan filenya.`;
}

/** The CVs to offer. A profile that was last saved before there was a list has only cv_url */
export function listCvs(profile?: { cvs?: Cv[] | null; cv_url?: string | null } | null): Cv[] {
  if (profile?.cvs?.length) return profile.cvs;
  return profile?.cv_url ? [{ label: "CV", url: profile.cv_url, track: null }] : [];
}

/** Our own files are saved under a readable name, a link to somewhere else opens in a new tab */
export function cvLink(cv: Cv, name: string) {
  if (!cv.url.includes("/storage/v1/object/public/")) return { href: cv.url, target: "_blank", rel: "noopener noreferrer" };
  const url = new URL(cv.url), title = [`CV ${name}`.trim(), cv.label === "CV" ? "" : cv.label].filter(Boolean).join(" - ");
  url.search = `?download=${encodeURIComponent(`${title.replace(/[\\/:*?"<>|]+/g, " ")}.${url.pathname.split(".").pop()}`)}`;
  return { href: url.href, download: true };
}

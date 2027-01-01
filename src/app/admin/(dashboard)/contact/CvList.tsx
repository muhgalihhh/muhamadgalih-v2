"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ArrowUp, ExternalLink, Loader2, Plus, Upload, X } from "lucide-react";
import { uploadFile } from "@/lib/uploadFile";
import { TRACKS, type Track } from "@/lib/tracks";
import type { Cv } from "@/lib/cvs";

const inputCls = "border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet/20 focus:border-violet transition bg-white";
const linkCls = "flex items-center gap-1 text-xs text-slate-500 hover:text-violet transition-colors disabled:opacity-40 disabled:pointer-events-none";

/** The CVs visitors can choose from, in this order */
export default function CvList({ cvs, setCvs }: { cvs: Cv[]; setCvs: Dispatch<SetStateAction<Cv[]>> }) {
  const [busy, setBusy] = useState<number | null>(null); // the row that is uploading; rows stay in place meanwhile
  const [error, setError] = useState("");

  const change = (i: number, part: Partial<Cv>) => setCvs((all) => all.map((cv, n) => (n === i ? { ...cv, ...part } : cv)));

  const upload = async (i: number, input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(i); setError("");
    const fd = new FormData();
    fd.set("file", file); fd.set("folder", "cv");
    try {
      const res = await uploadFile(fd);
      if (res.url) change(i, { url: res.url });
      else setError(res.error ?? "Upload gagal.");
    } catch {
      setError("Upload gagal. Di situs online, ukuran PDF maksimal sekitar 4 MB.");
    }
    setBusy(null);
    input.value = "";
  };

  return (
    <div className="p-6 space-y-4">
      {cvs.map((cv, i) => (
        <fieldset key={i} className="border border-slate-200 rounded-xl p-4 space-y-3">
          <legend className="px-1.5 text-xs font-semibold text-slate-500">CV {i + 1}{i === 0 && cvs.length > 1 ? " (paling atas)" : ""}</legend>
          <div className="grid sm:grid-cols-[1fr_12rem] gap-3">
            <input required aria-label={`Nama CV ${i + 1}`} value={cv.label} onChange={(e) => change(i, { label: e.target.value })} placeholder="Nama, mis. Full-stack developer" className={inputCls} />
            <select aria-label={`Bidang CV ${i + 1}`} value={cv.track ?? ""} onChange={(e) => change(i, { track: (e.target.value || null) as Track | null })} className={inputCls}>
              <option value="">Umum</option>
              {TRACKS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-3">
            <input required type="url" aria-label={`Link PDF CV ${i + 1}`} value={cv.url} onChange={(e) => change(i, { url: e.target.value })} placeholder="Upload PDF, atau tempel link-nya di sini" className={`${inputCls} flex-1 min-w-[14rem]`} />
            <label className={`flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-600 transition-colors ${busy === null ? "cursor-pointer hover:border-violet/30" : "opacity-60"}`}>
              {busy === i ? <Loader2 size={13} className="animate-spin text-violet" /> : <Upload size={13} className="text-slate-400" />}
              {busy === i ? "Uploading..." : cv.url ? "Ganti PDF" : "Upload PDF"}
              <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => upload(i, e.target)} disabled={busy !== null} />
            </label>
          </div>
          <div className="flex gap-5">
            {/^https?:/.test(cv.url) && <a href={cv.url} target="_blank" rel="noopener noreferrer" className={linkCls}><ExternalLink size={12} /> Lihat</a>}
            {i > 0 && <button type="button" disabled={busy !== null} onClick={() => setCvs((all) => all.with(i - 1, all[i]).with(i, all[i - 1]))} className={linkCls}><ArrowUp size={12} /> Naikkan</button>}
            <button type="button" disabled={busy !== null} onClick={() => setCvs((all) => all.filter((_, n) => n !== i))} className={`${linkCls} hover:text-red-500`}><X size={12} /> Hapus</button>
          </div>
        </fieldset>
      ))}
      {error && <p className="text-xs text-red-500">{error}</p>}
      <button type="button" onClick={() => setCvs((all) => [...all, { label: "", url: "", track: null }])} className="flex items-center gap-2 border border-dashed border-slate-300 hover:border-violet/40 rounded-xl px-4 py-2.5 text-sm text-slate-600 transition-colors">
        <Plus size={14} /> Tambah CV
      </button>
    </div>
  );
}

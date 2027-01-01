import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="min-h-[80vh]">
      <PageHeader title="This page wandered off" pose="lost">
        <p>The link might be old, or the project got a new address. The work is still here though.</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-3">
          <Link href="/works" className="bg-yellow text-[#1B1F4B] font-semibold px-6 py-3 rounded-full hover:-translate-y-0.5 active:translate-y-0 transition-transform">
            See my works
          </Link>
          <Link href="/" className="font-semibold underline underline-offset-4 decoration-ink/30 hover:decoration-ink">Back home</Link>
        </div>
      </PageHeader>
    </main>
  );
}

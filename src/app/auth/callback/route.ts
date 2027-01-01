import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Only ever to a page of this site: "//evil.com" and "@evil.com" would lead visitors away
  const to = searchParams.get("next") ?? "/", next = URL.canParse(to, origin) ? new URL(to, origin) : null;

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(next?.origin === origin ? next : origin);
}

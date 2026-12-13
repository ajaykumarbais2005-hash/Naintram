import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const { origin } = new URL(request.url);

  if (isSupabaseServerConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return NextResponse.redirect(`${origin}/login?error=signout_failed`, {
        status: 303,
      });
    }
  }

  return NextResponse.redirect(`${origin}/login`, { status: 303 });
}

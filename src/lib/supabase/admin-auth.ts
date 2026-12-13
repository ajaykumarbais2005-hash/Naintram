import { NextResponse } from "next/server";
import { createClient, isSupabaseServerConfigured } from "./server";
import type { ProfileRow } from "./types";

export async function getAuthenticatedProfile() {
  if (!isSupabaseServerConfigured()) {
    return { supabase: null, user: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, phone, role, created_at, updated_at")
    .eq("id", user.id)
    .single<ProfileRow>();

  return { supabase, user, profile: profile ?? null };
}

/**
 * Server-side admin guard for API Route Handlers.
 * Re-verifies the authenticated user via Supabase Auth and checks their role
 * directly from the `profiles` table—never trusting client headers or payloads.
 */
export async function requireAdminApi() {
  if (!isSupabaseServerConfigured()) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Supabase environment variables are not configured." },
        { status: 503 }
      ),
    };
  }

  const { supabase, user, profile } = await getAuthenticatedProfile();

  if (!supabase || !user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!profile || profile.role !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Forbidden: admin role required" },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true as const,
    supabase,
    user,
    profile,
  };
}

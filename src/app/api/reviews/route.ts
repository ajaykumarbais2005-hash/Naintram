import { NextResponse } from "next/server";
import { parseJsonBody, reviewSchema } from "@/lib/api-validation";
import { rateLimit } from "@/lib/rate-limit";
import { getAuthenticatedProfile } from "@/lib/supabase/admin-auth";

export async function POST(request: Request) {
  const limit = rateLimit(request, "reviews", 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many review attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter) },
      }
    );
  }

  const { supabase, user } = await getAuthenticatedProfile();
  if (!supabase || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = await parseJsonBody(request, reviewSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const productId = parsed.data.product_id;
  const rating = parsed.data.rating;
  const comment = parsed.data.comment;

  const { error } = await supabase.from("reviews").insert({
    product_id: productId,
    user_id: user.id,
    rating,
    comment,
  });
  if (error) {
    return NextResponse.json(
      { error: error.message.includes("violates") ? "Review not eligible or already submitted." : error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ submitted: true });
}

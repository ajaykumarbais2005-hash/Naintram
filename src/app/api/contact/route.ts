import { NextResponse } from "next/server";
import { contactSchema, parseJsonBody } from "@/lib/api-validation";
import { sendContactEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(request: Request) {
  const limit = rateLimit(request, "contact", 5, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter) },
      }
    );
  }

  const parsed = await parseJsonBody(request, contactSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  if (parsed.data.website) {
    return NextResponse.json({ submitted: true });
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
    })
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Unable to save your message." },
      { status: 500 }
    );
  }

  const emailResult = await sendContactEmail(parsed.data);
  if (!emailResult.ok) {
    console.error("Contact email failed:", emailResult.error);
  }

  return NextResponse.json({ submitted: true, messageId: data.id });
}

import { NextResponse } from "next/server";
import { parseJsonBody, pincodeSchema } from "@/lib/api-validation";
import { checkPincodeServiceability } from "@/lib/serviceability";

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, pincodeSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const pincode = parsed.data.pincode;
  const result = await checkPincodeServiceability(pincode);
  if (!result.serviceable) {
    return NextResponse.json(
      { error: result.error ?? "PIN code is not serviceable." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    serviceable: true,
    city: result.city,
    state: result.state,
  });
}

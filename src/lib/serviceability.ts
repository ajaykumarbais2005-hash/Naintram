import "server-only";

import { createServiceClient } from "@/lib/supabase/service";

export interface ServiceabilityResult {
  serviceable: boolean;
  city?: string;
  state?: string;
  error?: string;
}

export async function checkPincodeServiceability(
  pincode: string
): Promise<ServiceabilityResult> {
  const normalized = pincode.trim();
  if (!/^[0-9]{6}$/.test(normalized)) {
    return { serviceable: false, error: "Enter a valid 6-digit PIN code." };
  }

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("pincodes")
      .select("pincode,serviceable,city,state")
      .eq("pincode", normalized)
      .maybeSingle();

    if (error) {
      return { serviceable: false, error: error.message };
    }
    if (!data) {
      return {
        serviceable: false,
        error: "This PIN code is not currently serviceable.",
      };
    }

    return {
      serviceable: Boolean(data.serviceable),
      city: data.city ?? undefined,
      state: data.state ?? undefined,
      error: data.serviceable
        ? undefined
        : "This PIN code is not currently serviceable.",
    };
  } catch (error) {
    return {
      serviceable: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to check PIN code serviceability.",
    };
  }
}

// TODO: Replace the pincodes table lookup with a real courier serviceability API.

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { parseFormData, uploadSchema } from "@/lib/api-validation";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceClient } from "@/lib/supabase/service";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const parsed = parseFormData(formData, uploadSchema);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const file = parsed.data.file;
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are supported." },
      { status: 400 }
    );
  }
  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }

  const supabase = createServiceClient();
  const storage = supabase.storage;
  const { data: buckets, error: bucketListError } =
    await storage.listBuckets();
  if (bucketListError) {
    return NextResponse.json(
      { error: "Unable to access product image storage." },
      { status: 500 }
    );
  }

  if (!buckets?.some((bucket) => bucket.id === "product-images")) {
    const { error: createBucketError } = await storage.createBucket(
      "product-images",
      { public: true }
    );
    if (createBucketError) {
      return NextResponse.json(
        { error: "Unable to create product image storage." },
        { status: 500 }
      );
    }
  }

  const extension =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const path = `${randomUUID()}.${extension}`;
  const { error: uploadError } = await storage
    .from("product-images")
    .upload(path, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Unable to upload product image." },
      { status: 500 }
    );
  }

  const { data } = storage.from("product-images").getPublicUrl(path);
  return NextResponse.json({ imageUrl: data.publicUrl }, { status: 201 });
}

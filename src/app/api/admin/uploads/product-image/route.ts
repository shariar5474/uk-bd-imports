import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { requireAdminUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_BUCKETS = new Set([
  "product-images",
  "category-images",
  "brand-assets",
  "homepage-banners",
]);
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    await requireAdminUser();
    const formData = await request.formData();
    const file = formData.get("file");
    const requestedBucket = String(formData.get("bucket") || "product-images");
    const bucket = ALLOWED_BUCKETS.has(requestedBucket)
      ? requestedBucket
      : "product-images";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WEBP images are supported." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be 8 MB or smaller." },
        { status: 400 }
      );
    }

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    if (isSupabaseConfigured()) {
      const admin = createAdminSupabaseClient();
      if (!admin) throw new Error("Storage admin unavailable");
      const storagePath = `catalog/${fileName}`;
      const { error } = await admin.storage
        .from(bucket)
        .upload(storagePath, bytes, {
          contentType: file.type,
          upsert: false,
        });
      if (error) throw new Error(error.message);

      const { data: pub } = admin.storage
        .from(bucket)
        .getPublicUrl(storagePath);
      return NextResponse.json({ url: pub.publicUrl });
    }

    const subFolder = bucket === "homepage-banners" ? "banners" : "products";
    const uploadDir = path.join(process.cwd(), "public", "uploads", subFolder);
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, fileName), bytes);
    return NextResponse.json({ url: `/uploads/${subFolder}/${fileName}` });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json(
      { error: msg },
      { status: msg === "UNAUTHORIZED" ? 401 : msg === "FORBIDDEN" ? 403 : 400 }
    );
  }
}

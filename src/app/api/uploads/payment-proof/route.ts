import { NextResponse } from "next/server";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WEBP, or PDF files are allowed." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File size exceeds 5 MB limit." },
        { status: 400 }
      );
    }

    const ext = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1];
    const safeName = `${crypto.randomUUID()}.${ext}`;
    const folder = user?.id || "guest";
    const storagePath = `${folder}/${safeName}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    if (isSupabaseConfigured()) {
      const admin = createAdminSupabaseClient();
      if (!admin) throw new Error("Storage admin unavailable");
      const { error } = await admin.storage
        .from("payment-proofs")
        .upload(storagePath, bytes, {
          contentType: file.type,
          upsert: false,
        });
      if (error) throw new Error(error.message);
      return NextResponse.json({ path: storagePath });
    }

    // Store outside public/ so payment proofs are never directly exposed
    const dir = path.join(os.tmpdir(), "ukbd-private-proofs", folder);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, safeName), bytes);
    return NextResponse.json({ path: `private://${storagePath}` });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 }
    );
  }
}

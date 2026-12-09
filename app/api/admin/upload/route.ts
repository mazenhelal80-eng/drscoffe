// ==============================================================================
// DR's Coffee — Admin Image Upload API (Supabase Storage)
// File: app/api/admin/upload/route.ts
// Uploads product & category images to public bucket `product-images`.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "رفع الصور متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "products").replace(/[^a-z0-9-_]/gi, "");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "NO_FILE", message: "يرجى اختيار صورة للرفع." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "INVALID_TYPE", message: "صيغة الصورة غير مدعومة (يرجى استخدام JPG أو PNG أو WebP)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "FILE_TOO_LARGE", message: "حجم الصورة يتجاوز الحد الأقصى (5 ميجابايت)." },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const adminClient = getAdminClient();
    const { error: uploadErr } = await adminClient.storage
      .from("product-images")
      .upload(filePath, new Uint8Array(arrayBuffer), {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json({ error: "UPLOAD_FAILED", message: uploadErr.message }, { status: 400 });
    }

    const { data: urlData } = adminClient.storage.from("product-images").getPublicUrl(filePath);

    return NextResponse.json({
      success: true,
      url: urlData.publicUrl,
      path: filePath,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "فشل رفع الصورة.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

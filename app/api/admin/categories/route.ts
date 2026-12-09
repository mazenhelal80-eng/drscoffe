// ==============================================================================
// DR's Coffee — Super Admin Category Management API
// File: app/api/admin/categories/route.ts
// Full CRUD with safe deletion and optional product reassignment.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager", "branch_tablet"]);
    } catch {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "يرجى تسجيل الدخول بحساب الإدارة أولاً." },
        { status: 401 }
      );
    }

    const adminClient = getAdminClient();
    const [catsRes, prodsRes] = await Promise.all([
      adminClient.from("categories").select("*").order("display_order", { ascending: true }),
      adminClient.from("products").select("id, category_id"),
    ]);

    if (catsRes.error) {
      return NextResponse.json({ error: "FETCH_FAILED", message: catsRes.error.message }, { status: 400 });
    }

    const counts = new Map<string, number>();
    for (const p of prodsRes.data || []) {
      const cid = (p as { category_id: string }).category_id;
      counts.set(cid, (counts.get(cid) ?? 0) + 1);
    }

    const categories = (catsRes.data || []).map((c) => ({
      ...(c as Record<string, unknown>),
      product_count: counts.get((c as { id: string }).id) ?? 0,
    }));

    return NextResponse.json({ success: true, categories });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json({ error: "FORBIDDEN", message: "غير مصرح بإنشاء التصنيفات." }, { status: 403 });
    }

    const body = await request.json();
    const nameAr = String(body.name_ar || "").trim();
    const nameEn = String(body.name_en || "").trim();
    const type = String(body.type || "beans").trim();
    const slug = slugify(String(body.slug || nameEn || nameAr)) || `cat-${Date.now()}`;

    if (!nameAr || !nameEn) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "يرجى إدخال اسم التصنيف بالعربية والإنجليزية." },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("categories")
      .insert({
        slug,
        name_ar: nameAr,
        name_en: nameEn,
        description_ar: body.description_ar ? String(body.description_ar).trim() : null,
        description_en: body.description_en ? String(body.description_en).trim() : null,
        image_url: body.image_url ? String(body.image_url).trim() : null,
        type,
        display_order: Number(body.display_order ?? 0),
        is_active: body.is_active !== false,
        is_visible: body.is_visible !== false,
      } as never)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "CREATE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, category: data }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json({ error: "FORBIDDEN", message: "غير مصرح بتعديل التصنيفات." }, { status: 403 });
    }

    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "MISSING_ID", message: "معرف التصنيف مطلوب." }, { status: 400 });
    }

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name_ar !== undefined) updateData.name_ar = String(body.name_ar).trim();
    if (body.name_en !== undefined) updateData.name_en = String(body.name_en).trim();
    if (body.slug !== undefined) updateData.slug = slugify(String(body.slug));
    if (body.description_ar !== undefined) updateData.description_ar = body.description_ar ? String(body.description_ar).trim() : null;
    if (body.description_en !== undefined) updateData.description_en = body.description_en ? String(body.description_en).trim() : null;
    if (body.image_url !== undefined) updateData.image_url = body.image_url ? String(body.image_url).trim() : null;
    if (body.type !== undefined) updateData.type = String(body.type).trim();
    if (body.display_order !== undefined) updateData.display_order = Number(body.display_order);
    if (typeof body.is_active === "boolean") updateData.is_active = body.is_active;
    if (typeof body.is_visible === "boolean") updateData.is_visible = body.is_visible;

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("categories")
      .update(updateData as never)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "UPDATE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, category: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager"]);
    } catch {
      return NextResponse.json({ error: "FORBIDDEN", message: "غير مصرح بحذف التصنيفات." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const reassignTo = searchParams.get("reassignTo");

    if (!id) {
      return NextResponse.json({ error: "MISSING_ID", message: "معرف التصنيف مطلوب." }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const { count } = await adminClient
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if (count && count > 0) {
      if (!reassignTo || reassignTo === id) {
        return NextResponse.json(
          {
            error: "CATEGORY_HAS_PRODUCTS",
            productCount: count,
            message: `لا يمكن حذف التصنيف لوجود ${count} منتج مرتبط به. يرجى اختيار تصنيف بديل لنقل المنتجات إليه أولاً.`,
          },
          { status: 409 }
        );
      }

      const { error: moveErr } = await adminClient
        .from("products")
        .update({ category_id: reassignTo, updated_at: new Date().toISOString() } as never)
        .eq("category_id", id);

      if (moveErr) {
        return NextResponse.json({ error: "REASSIGN_FAILED", message: moveErr.message }, { status: 400 });
      }
    }

    const { error } = await adminClient.from("categories").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: "DELETE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "تم حذف التصنيف بأمان." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

// ==============================================================================
// DR's Coffee — Super Admin Add-ons & Drink Extras API
// File: app/api/admin/addons/route.ts
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";

export async function GET() {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager", "branch_tablet"]);
    } catch {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("product_addons" as never)
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "FETCH_FAILED", message: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true, addons: data || [] });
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
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const body = await request.json();
    const nameAr = String(body.name_ar || "").trim();
    const nameEn = String(body.name_en || "").trim();
    const price = Number(body.price);

    if (!nameAr || !nameEn || Number.isNaN(price) || price < 0) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "يرجى إدخال اسم الإضافة والسعر الصحيح." },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("product_addons" as never)
      .insert({
        product_id: body.product_id || null,
        name_ar: nameAr,
        name_en: nameEn,
        price,
        is_available: body.is_available !== false,
        display_order: Number(body.display_order ?? 0),
      } as never)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "CREATE_FAILED", message: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true, addon: data }, { status: 201 });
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
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) return NextResponse.json({ error: "MISSING_ID" }, { status: 400 });

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name_ar !== undefined) updateData.name_ar = String(body.name_ar).trim();
    if (body.name_en !== undefined) updateData.name_en = String(body.name_en).trim();
    if (body.price !== undefined) updateData.price = Number(body.price);
    if (body.product_id !== undefined) updateData.product_id = body.product_id || null;
    if (typeof body.is_available === "boolean") updateData.is_available = body.is_available;
    if (body.display_order !== undefined) updateData.display_order = Number(body.display_order);

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("product_addons" as never)
      .update(updateData as never)
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: "UPDATE_FAILED", message: error.message }, { status: 400 });
    return NextResponse.json({ success: true, addon: data });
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
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "MISSING_ID" }, { status: 400 });

    const adminClient = getAdminClient();
    const { error } = await adminClient.from("product_addons" as never).delete().eq("id", id);
    if (error) return NextResponse.json({ error: "DELETE_FAILED", message: error.message }, { status: 400 });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

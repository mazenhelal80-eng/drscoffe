// ==============================================================================
// DR's Coffee — Super Admin Discounts & Promotions API
// File: app/api/admin/discounts/route.ts
// Manages percentage and fixed discounts with start/end windows & priority.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";

export async function GET() {
  try {
    try {
      await requireAdmin(["super_admin", "store_manager", "branch_tablet"]);
    } catch {
      return NextResponse.json({ error: "UNAUTHORIZED", message: "يرجى تسجيل الدخول بحساب الإدارة أولاً." }, { status: 401 });
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("discounts" as never)
      .select("*")
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "FETCH_FAILED", message: error.message }, { status: 400 });
    }

    // Exclude system coupon-only offers (requires_coupon = true) from ordinary automatic discounts
    const automaticDiscounts = ((data || []) as Array<Record<string, unknown>>).filter(
      (d) => d.requires_coupon !== true
    );

    return NextResponse.json({ success: true, discounts: automaticDiscounts });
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
      return NextResponse.json({ error: "FORBIDDEN", message: "غير مصرح بإنشاء العروض والخصومات." }, { status: 403 });
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const displayLabel = String(body.display_label || "").trim();
    const discountType = body.discount_type === "fixed" ? "fixed" : "percentage";
    const discountValue = Number(body.discount_value);

    if (!name || !displayLabel || Number.isNaN(discountValue) || discountValue <= 0) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "يرجى إدخال اسم العرض والشارة وقيمة خصم صحيحة." },
        { status: 400 }
      );
    }

    if (discountType === "percentage" && discountValue > 100) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "نسبة الخصم لا يمكن أن تتجاوز 100%." },
        { status: 400 }
      );
    }

    const startsAt = body.starts_at ? new Date(body.starts_at).toISOString() : null;
    const endsAt = body.ends_at ? new Date(body.ends_at).toISOString() : null;

    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      return NextResponse.json(
        { error: "INVALID_DATES", message: "تاريخ انتهاء العرض يجب أن يكون بعد تاريخ البدء." },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("discounts" as never)
      .insert({
        name,
        display_label: displayLabel,
        discount_type: discountType,
        discount_value: discountValue,
        product_id: body.product_id || null,
        variant_id: body.variant_id || null,
        category_id: body.category_id || null,
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: body.is_active !== false,
        priority: Number(body.priority ?? 0),
      } as never)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "CREATE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, discount: data }, { status: 201 });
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
      return NextResponse.json({ error: "FORBIDDEN", message: "غير مصرح بتعديل الخصومات." }, { status: 403 });
    }

    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "MISSING_ID", message: "معرف الخصم مطلوب." }, { status: 400 });
    }

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.display_label !== undefined) updateData.display_label = String(body.display_label).trim();
    if (body.discount_type !== undefined) updateData.discount_type = body.discount_type;
    if (body.discount_value !== undefined) updateData.discount_value = Number(body.discount_value);
    if (body.product_id !== undefined) updateData.product_id = body.product_id || null;
    if (body.variant_id !== undefined) updateData.variant_id = body.variant_id || null;
    if (body.category_id !== undefined) updateData.category_id = body.category_id || null;
    if (body.starts_at !== undefined) updateData.starts_at = body.starts_at ? new Date(body.starts_at).toISOString() : null;
    if (body.ends_at !== undefined) updateData.ends_at = body.ends_at ? new Date(body.ends_at).toISOString() : null;
    if (typeof body.is_active === "boolean") updateData.is_active = body.is_active;
    if (body.priority !== undefined) updateData.priority = Number(body.priority);

    const adminClient = getAdminClient();
    const { data: existingDisc } = await adminClient
      .from("discounts" as never)
      .select("id, requires_coupon")
      .eq("id", id)
      .maybeSingle();

    if ((existingDisc as { requires_coupon?: boolean } | null)?.requires_coupon === true) {
      return NextResponse.json(
        {
          error: "COUPON_OFFER_PROTECTED",
          message: "عروض الكوبونات الترحيبية تُدار بشكل مستقل ولا يمكن تعديلها من قائمة الخصومات التلقائية.",
        },
        { status: 403 }
      );
    }

    const { data, error } = await adminClient
      .from("discounts" as never)
      .update(updateData as never)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: "UPDATE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, discount: data });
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
      return NextResponse.json({ error: "FORBIDDEN", message: "غير مصرح بحذف الخصومات." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "MISSING_ID", message: "معرف الخصم مطلوب." }, { status: 400 });
    }

    const adminClient = getAdminClient();
    const { data: existingDisc } = await adminClient
      .from("discounts" as never)
      .select("id, requires_coupon")
      .eq("id", id)
      .maybeSingle();

    if ((existingDisc as { requires_coupon?: boolean } | null)?.requires_coupon === true) {
      return NextResponse.json(
        {
          error: "COUPON_OFFER_PROTECTED",
          message: "لا يمكن حذف عرض الكوبون الترحيبي من قائمة الخصومات التلقائية.",
        },
        { status: 403 }
      );
    }

    const { error } = await adminClient.from("discounts" as never).delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: "DELETE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "تم حذف العرض بنجاح." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

// ==============================================================================
// DR's Coffee — Super Admin Product & Variant Management API
// File: app/api/admin/products/route.ts
// Full CRUD, duplication, variant management (150g min for coffee), and safe delete.
// ==============================================================================

import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/security/auth";
import { MIN_PACKAGE_GRAMS } from "@/lib/data/products";
import { isCoffeeProductType } from "@/types/commerce";

interface VariantInput {
  id?: string;
  variant_key: string;
  label_ar: string;
  label_en: string;
  weight_grams?: number | null;
  size_ml?: number | null;
  price: number;
  sku?: string | null;
  stock_quantity?: number | null;
  track_inventory?: boolean;
  variant_type?: "weight" | "size" | "unit";
  is_available?: boolean;
  display_order?: number;
}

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
    const [prodsRes, catsRes, addonsRes] = await Promise.all([
      adminClient
        .from("products")
        .select("*, product_variants(*)")
        .order("display_priority", { ascending: false })
        .order("created_at", { ascending: false }),
      adminClient
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true }),
      adminClient
        .from("product_addons" as never)
        .select("*")
        .order("display_order", { ascending: true }),
    ]);

    if (prodsRes.error) {
      return NextResponse.json(
        { error: "FETCH_FAILED", message: prodsRes.error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      products: prodsRes.data || [],
      categories: catsRes.data || [],
      addons: addonsRes.data || [],
    });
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
      return NextResponse.json(
        { error: "FORBIDDEN", message: "إنشاء المنتجات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const adminClient = getAdminClient();

    // Duplicate existing product
    if (body.action === "duplicate" && body.sourceProductId) {
      const { data: source, error: srcErr } = await adminClient
        .from("products")
        .select("*, product_variants(*)")
        .eq("id", body.sourceProductId)
        .maybeSingle();

      if (srcErr || !source) {
        return NextResponse.json(
          { error: "NOT_FOUND", message: "المنتج الأصلي غير موجود." },
          { status: 404 }
        );
      }

      const src = source as Record<string, unknown>;
      const suffix = Math.floor(1000 + Math.random() * 9000);
      const newSlug = `${src.slug}-copy-${suffix}`;

      const { data: created, error: createErr } = await adminClient
        .from("products")
        .insert({
          slug: newSlug,
          category_id: src.category_id,
          name_ar: `${src.name_ar} (نسخة)`,
          name_en: `${src.name_en} (Copy)`,
          description_ar: src.description_ar,
          description_en: src.description_en,
          image_url: src.image_url,
          additional_images: src.additional_images ?? [],
          sku: src.sku ? `${src.sku}-${suffix}` : null,
          roast_level: src.roast_level,
          origin: src.origin,
          flavor_notes: src.flavor_notes ?? [],
          preparation_recommendations: src.preparation_recommendations ?? [],
          temperature_options: src.temperature_options ?? [],
          product_type: src.product_type,
          badge_label: src.badge_label,
          is_featured: false,
          is_best_seller: false,
          is_published: false,
          is_active: true,
          display_priority: src.display_priority ?? 0,
        } as never)
        .select()
        .single();

      if (createErr || !created) {
        return NextResponse.json(
          { error: "DUPLICATE_FAILED", message: createErr?.message || "فشل نسخ المنتج." },
          { status: 400 }
        );
      }

      const srcVariants = (src.product_variants as VariantInput[] | undefined) || [];
      if (srcVariants.length > 0) {
        await adminClient.from("product_variants").insert(
          srcVariants.map((v) => ({
            product_id: (created as { id: string }).id,
            variant_key: v.variant_key,
            label_ar: v.label_ar,
            label_en: v.label_en,
            weight_grams: v.weight_grams ?? null,
            size_ml: v.size_ml ?? null,
            price: v.price,
            sku: v.sku ? `${v.sku}-${suffix}` : null,
            stock_quantity: v.stock_quantity ?? null,
            track_inventory: Boolean(v.track_inventory),
            variant_type: v.variant_type ?? "weight",
            is_available: v.is_available !== false,
            display_order: v.display_order ?? 0,
          })) as never
        );
      }

      return NextResponse.json({ success: true, product: created }, { status: 201 });
    }

    // Standard Product Creation
    const nameAr = String(body.name_ar || "").trim();
    const nameEn = String(body.name_en || nameAr).trim();
    const descriptionAr = String(body.description_ar || "").trim();
    const categoryId = String(body.category_id || "").trim();
    const productType = String(body.product_type || "beans").trim();
    const slug = slugify(String(body.slug || nameEn || nameAr)) || `product-${Date.now()}`;
    const imageUrl = String(body.image_url || "/images/products/drs-special-blend.jpg").trim();
    const variants: VariantInput[] = Array.isArray(body.variants) ? body.variants : [];

    if (!nameAr || !descriptionAr || !categoryId) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "يرجى إدخال اسم المنتج والوصف والتصنيف." },
        { status: 400 }
      );
    }

    const enabledVariants = variants.filter((v) => v.is_available !== false);
    if (enabledVariants.length === 0) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "يجب تفعيل وزن أو حجم واحد على الأقل بسعر صحيح." },
        { status: 400 }
      );
    }

    for (const v of variants) {
      if (v.is_available !== false && (Number(v.price) <= 0 || Number.isNaN(Number(v.price)))) {
        return NextResponse.json(
          { error: "INVALID_PRICE", message: "يجب أن يكون سعر كل خيار مفعل أكبر من صفر." },
          { status: 400 }
        );
      }
      if (isCoffeeProductType(productType) && v.weight_grams !== null && v.weight_grams !== undefined && Number(v.weight_grams) < MIN_PACKAGE_GRAMS) {
        return NextResponse.json(
          {
            error: "MIN_WEIGHT_VIOLATION",
            message: `الحد الأدنى لوزن عبوة القهوة هو ${MIN_PACKAGE_GRAMS} جرام.`,
          },
          { status: 400 }
        );
      }
    }

    const { data: createdProduct, error: prodErr } = await adminClient
      .from("products")
      .insert({
        slug,
        category_id: categoryId,
        name_ar: nameAr,
        name_en: nameEn,
        description_ar: descriptionAr,
        description_en: body.description_en ? String(body.description_en).trim() : null,
        image_url: imageUrl,
        additional_images: Array.isArray(body.additional_images) ? body.additional_images : [],
        sku: body.sku ? String(body.sku).trim() : null,
        product_type: productType,
        roast_level: body.roast_level ? String(body.roast_level).trim() : null,
        origin: body.origin ? String(body.origin).trim() : null,
        flavor_notes: Array.isArray(body.flavor_notes) ? body.flavor_notes : [],
        preparation_recommendations: Array.isArray(body.preparation_recommendations)
          ? body.preparation_recommendations
          : [],
        temperature_options: Array.isArray(body.temperature_options)
          ? body.temperature_options
          : [],
        badge_label: body.badge_label ? String(body.badge_label).trim() : null,
        is_featured: Boolean(body.is_featured),
        is_best_seller: Boolean(body.is_best_seller),
        is_published: body.is_published !== false,
        is_active: body.is_active !== false,
        display_priority: Number(body.display_priority ?? 0),
      } as never)
      .select()
      .single();

    if (prodErr || !createdProduct) {
      return NextResponse.json(
        { error: "CREATE_FAILED", message: prodErr?.message || "فشل إنشاء المنتج." },
        { status: 400 }
      );
    }

    const productId = (createdProduct as { id: string }).id;

    const variantRows = variants.map((v, idx) => ({
      product_id: productId,
      variant_key: String(v.variant_key).trim(),
      label_ar: String(v.label_ar).trim(),
      label_en: String(v.label_en || v.variant_key).trim(),
      weight_grams: v.weight_grams ? Number(v.weight_grams) : null,
      size_ml: v.size_ml ? Number(v.size_ml) : null,
      price: Number(v.price),
      sku: v.sku ? String(v.sku).trim() : null,
      stock_quantity:
        v.stock_quantity !== null && v.stock_quantity !== undefined && v.stock_quantity !== ("" as unknown)
          ? Number(v.stock_quantity)
          : null,
      track_inventory: Boolean(v.track_inventory),
      variant_type: v.variant_type || (isCoffeeProductType(productType) ? "weight" : "size"),
      is_available: v.is_available !== false,
      display_order: v.display_order ?? idx,
    }));

    const { error: varErr } = await adminClient
      .from("product_variants")
      .insert(variantRows as never);

    if (varErr) {
      // Roll back orphan product if variants insert fails
      await adminClient.from("products").delete().eq("id", productId);
      return NextResponse.json(
        { error: "VARIANT_CREATE_FAILED", message: varErr.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, product: createdProduct }, { status: 201 });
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
      return NextResponse.json(
        { error: "FORBIDDEN", message: "تعديل المنتجات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const adminClient = getAdminClient();

    // Quick toggle publish / active / featured / best_seller
    if (body.type === "toggle_product") {
      const { productId, field, value, isPublished } = body;
      const updateObj: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (field && ["is_published", "is_active", "is_featured", "is_best_seller"].includes(field)) {
        updateObj[field] = Boolean(value);
      } else if (typeof isPublished === "boolean") {
        updateObj.is_published = isPublished;
      }

      const { error } = await adminClient
        .from("products")
        .update(updateObj as never)
        .eq("id", productId);

      if (error) {
        return NextResponse.json({ error: "UPDATE_FAILED", message: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: "تم تحديث حالة المنتج." });
    }

    // Full product edit + variants sync
    if (body.type === "update_product") {
      const { productId, product, variants } = body;
      if (!productId || !product) {
        return NextResponse.json({ error: "INVALID_PAYLOAD", message: "بيانات التحديث ناقصة." }, { status: 400 });
      }

      const productType = String(product.product_type || "beans");
      if (Array.isArray(variants) && isCoffeeProductType(productType)) {
        for (const v of variants as VariantInput[]) {
          if (v.weight_grams !== null && v.weight_grams !== undefined && Number(v.weight_grams) < MIN_PACKAGE_GRAMS) {
            return NextResponse.json(
              {
                error: "MIN_WEIGHT_VIOLATION",
                message: `الحد الأدنى لوزن عبوة القهوة هو ${MIN_PACKAGE_GRAMS} جرام.`,
              },
              { status: 400 }
            );
          }
        }
      }

      const { error: prodErr } = await adminClient
        .from("products")
        .update({
          slug: slugify(String(product.slug || product.name_en || product.name_ar)),
          category_id: product.category_id,
          name_ar: String(product.name_ar).trim(),
          name_en: String(product.name_en || product.name_ar).trim(),
          description_ar: String(product.description_ar).trim(),
          description_en: product.description_en ? String(product.description_en).trim() : null,
          image_url: String(product.image_url).trim(),
          additional_images: Array.isArray(product.additional_images) ? product.additional_images : [],
          sku: product.sku ? String(product.sku).trim() : null,
          product_type: productType,
          roast_level: product.roast_level ? String(product.roast_level).trim() : null,
          origin: product.origin ? String(product.origin).trim() : null,
          flavor_notes: Array.isArray(product.flavor_notes) ? product.flavor_notes : [],
          preparation_recommendations: Array.isArray(product.preparation_recommendations)
            ? product.preparation_recommendations
            : [],
          temperature_options: Array.isArray(product.temperature_options)
            ? product.temperature_options
            : [],
          badge_label: product.badge_label ? String(product.badge_label).trim() : null,
          is_featured: Boolean(product.is_featured),
          is_best_seller: Boolean(product.is_best_seller),
          is_published: Boolean(product.is_published),
          is_active: product.is_active !== false,
          display_priority: Number(product.display_priority ?? 0),
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", productId);

      if (prodErr) {
        return NextResponse.json({ error: "UPDATE_FAILED", message: prodErr.message }, { status: 400 });
      }

      // Sync variants if provided
      if (Array.isArray(variants)) {
        for (let idx = 0; idx < variants.length; idx++) {
          const v = variants[idx] as VariantInput;
          const payload = {
            product_id: productId,
            variant_key: String(v.variant_key).trim(),
            label_ar: String(v.label_ar).trim(),
            label_en: String(v.label_en || v.variant_key).trim(),
            weight_grams: v.weight_grams ? Number(v.weight_grams) : null,
            size_ml: v.size_ml ? Number(v.size_ml) : null,
            price: Number(v.price),
            sku: v.sku ? String(v.sku).trim() : null,
            stock_quantity:
              v.stock_quantity !== null && v.stock_quantity !== undefined && v.stock_quantity !== ("" as unknown)
                ? Number(v.stock_quantity)
                : null,
            track_inventory: Boolean(v.track_inventory),
            variant_type: v.variant_type || (isCoffeeProductType(productType) ? "weight" : "size"),
            is_available: v.is_available !== false,
            display_order: v.display_order ?? idx,
            updated_at: new Date().toISOString(),
          };

          if (v.id) {
            await adminClient.from("product_variants").update(payload as never).eq("id", v.id);
          } else {
            await adminClient
              .from("product_variants")
              .upsert(payload as never, { onConflict: "product_id,variant_key" });
          }
        }
      }

      return NextResponse.json({ success: true, message: "تم حفظ تعديلات المنتج بنجاح." });
    }

    // Update single variant
    if (body.type === "update_variant") {
      const { variantId, price, isAvailable, stockQuantity, sku } = body;
      const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof price === "number" && price >= 0) updateData.price = price;
      if (typeof isAvailable === "boolean") updateData.is_available = isAvailable;
      if (stockQuantity !== undefined) updateData.stock_quantity = stockQuantity;
      if (sku !== undefined) updateData.sku = sku;

      const { error } = await adminClient
        .from("product_variants")
        .update(updateData as never)
        .eq("id", variantId);

      if (error) {
        return NextResponse.json({ error: "UPDATE_FAILED", message: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: "تم تحديث الخيار بنجاح." });
    }

    // Delete single variant
    if (body.type === "delete_variant" && body.variantId) {
      const { error } = await adminClient
        .from("product_variants")
        .delete()
        .eq("id", body.variantId);
      if (error) {
        return NextResponse.json({ error: "DELETE_FAILED", message: error.message }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: "تم حذف الخيار." });
    }

    return NextResponse.json({ error: "INVALID_ACTION", message: "إجراء غير صالح." }, { status: 400 });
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
      return NextResponse.json(
        { error: "FORBIDDEN", message: "حذف المنتجات متاح للمدير العام ومدير المتجر فقط." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("id");
    if (!productId) {
      return NextResponse.json({ error: "MISSING_ID", message: "معرف المنتج مطلوب." }, { status: 400 });
    }

    const adminClient = getAdminClient();

    // Safeguard: check historical orders referencing this product
    const { count } = await adminClient
      .from("order_items")
      .select("id", { count: "exact", head: true })
      .eq("product_id", productId);

    if (count && count > 0) {
      // Soft-deactivate instead of destroying historical links
      await adminClient
        .from("products")
        .update({ is_active: false, is_published: false, updated_at: new Date().toISOString() } as never)
        .eq("id", productId);

      return NextResponse.json({
        success: true,
        softDeleted: true,
        message: "المنتج مرتبط بطلبات سابقة، لذلك تم إيقافه وإخفاؤه من المتجر حفاظاً على سجل الطلبات.",
      });
    }

    const { error } = await adminClient.from("products").delete().eq("id", productId);
    if (error) {
      return NextResponse.json({ error: "DELETE_FAILED", message: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, softDeleted: false, message: "تم حذف المنتج نهائياً." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "حدث خطأ في النظام.";
    return NextResponse.json({ error: "INTERNAL_ERROR", message }, { status: 500 });
  }
}

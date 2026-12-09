// ==============================================================================
// DR's Coffee — Public Dynamic Catalog API
// File: app/api/catalog/route.ts
// Returns live published categories, products, variants, active discounts, and
// available add-ons from Supabase with centralized server-side pricing.
// ==============================================================================

import { NextResponse } from "next/server";
import { getPublicCatalog } from "@/lib/data/catalog.server";

export async function GET() {
  try {
    const catalog = await getPublicCatalog();
    return NextResponse.json({
      success: true,
      ...catalog,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "فشل تحميل الكتالوج.";
    return NextResponse.json({ error: "CATALOG_ERROR", message }, { status: 500 });
  }
}

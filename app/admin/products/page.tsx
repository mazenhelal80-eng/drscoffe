"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  Suspense,
} from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ProductImageUploader from "@/components/admin/ProductImageUploader";
import {
  formatPrice,
  GRIND_OPTIONS,
  MIN_PACKAGE_GRAMS,
  type GrindKey,
} from "@/lib/data/products";
import { roundMoney } from "@/lib/services/pricing";
import { isCoffeeProductType, isDrinkProductType } from "@/types/commerce";

interface AdminVariant {
  id?: string;
  variant_key: string;
  label_ar: string;
  label_en: string;
  weight_grams: number | null;
  price: number;
  isManualOverride: boolean;
  sku: string;
  stock_quantity: string;
  track_inventory: boolean;
  variant_type: "weight" | "size" | "unit";
  is_available: boolean;
  display_order: number;
}

interface AdminProductRow {
  id: string;
  slug: string;
  category_id: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string | null;
  image_url: string;
  additional_images?: string[];
  sku?: string | null;
  product_type: string;
  roast_level: string | null;
  origin?: string | null;
  flavor_notes?: string[];
  preparation_recommendations?: string[];
  temperature_options?: string[];
  badge_label?: string | null;
  is_featured: boolean;
  is_best_seller?: boolean;
  is_published: boolean;
  is_active?: boolean;
  display_priority?: number;
  product_variants?: Array<{
    id: string;
    variant_key: string;
    label_ar: string;
    label_en: string;
    weight_grams: number | null;
    price: number;
    sku?: string | null;
    stock_quantity?: number | null;
    track_inventory?: boolean;
    variant_type?: "weight" | "size" | "unit";
    is_available: boolean;
    display_order?: number;
  }>;
}

interface AdminCategoryOption {
  id: string;
  name_ar: string;
  type: string;
}

const PRODUCT_TYPES = [
  { value: "beans", label: "توليفات بن الدوك (حبوب / بن معبأ)" },
  { value: "drinks", label: "مشروبات (إسبريسو وابتكارات)" },
  { value: "hot_drinks", label: "مشروبات ساخنة" },
  { value: "cold_drinks", label: "مشروبات باردة ومثلجة" },
  { value: "addons", label: "إضافات وملحقات" },
  { value: "accessories", label: "أدوات تحضير" },
];

const COFFEE_WEIGHT_TEMPLATES = [
  { key: "150g", label_ar: "150 جرام", label_en: "150g", grams: 150, order: 0 },
  { key: "250g", label_ar: "ربع كيلو (250g)", label_en: "250g", grams: 250, order: 1 },
  { key: "500g", label_ar: "نصف كيلو (500g)", label_en: "500g", grams: 500, order: 2 },
  { key: "1000g", label_ar: "كيلو كامل (1kg)", label_en: "1kg", grams: 1000, order: 3 },
] as const;

const ALL_GRIND_KEYS: GrindKey[] = GRIND_OPTIONS.map((g) => g.key);

function calcWeightPrice(pricePerKg: number, grams: number | null): number {
  if (!grams || !Number.isFinite(pricePerKg) || pricePerKg <= 0) return 0;
  return roundMoney((pricePerKg * grams) / 1000);
}

function buildCoffeeVariants(pricePerKg: number): AdminVariant[] {
  return COFFEE_WEIGHT_TEMPLATES.map((t) => ({
    variant_key: t.key,
    label_ar: t.label_ar,
    label_en: t.label_en,
    weight_grams: t.grams,
    price: calcWeightPrice(pricePerKg, t.grams),
    isManualOverride: false,
    sku: "",
    stock_quantity: "",
    track_inventory: false,
    variant_type: "weight",
    is_available: true,
    display_order: t.order,
  }));
}

function buildDrinkVariants(): AdminVariant[] {
  return [
    {
      variant_key: "standard",
      label_ar: "حجم قياسي",
      label_en: "Standard",
      weight_grams: null,
      price: 0,
      isManualOverride: true,
      sku: "",
      stock_quantity: "",
      track_inventory: false,
      variant_type: "size",
      is_available: true,
      display_order: 0,
    },
  ];
}

function getPriceRangeLabel(variants?: AdminProductRow["product_variants"]): string | null {
  const activePrices = (variants || [])
    .filter((v) => v.is_available && Number(v.price) > 0)
    .map((v) => Number(v.price));
  if (activePrices.length === 0) return null;
  const min = Math.min(...activePrices);
  const max = Math.max(...activePrices);
  if (min === max) return formatPrice(min);
  return `${formatPrice(min)} — ${formatPrice(max)}`;
}

function AdminProductsManager() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("priority");

  // Single source of truth for modal visibility
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Unsaved changes confirmation dialog
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");

  // Secondary modals
  const [previewProduct, setPreviewProduct] = useState<AdminProductRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Essential form fields
  const [productType, setProductType] = useState("beans");
  const [nameAr, setNameAr] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [pricePerKgInput, setPricePerKgInput] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [variants, setVariants] = useState<AdminVariant[]>(() => buildCoffeeVariants(0));
  const [selectedGrinds, setSelectedGrinds] = useState<GrindKey[]>(ALL_GRIND_KEYS);
  const [tempHot, setTempHot] = useState(true);
  const [tempIced, setTempIced] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Advanced collapsible fields
  const [nameEn, setNameEn] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [origin, setOrigin] = useState("");
  const [roastLevel, setRoastLevel] = useState("");
  const [flavorNotesText, setFlavorNotesText] = useState("");
  const [badgeLabel, setBadgeLabel] = useState("");
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [displayPriority, setDisplayPriority] = useState("0");

  // Track URL-driven modal trigger without conflicting re-open loops
  const openedViaUrlRef = useRef<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل تحميل المنتجات.");
      setProducts(data.products || []);
      setCategories(data.categories || []);
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "خطأ في تحميل البيانات." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Serialize current form values for accurate unsaved-changes detection
  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        productType,
        nameAr,
        categoryId,
        descriptionAr,
        pricePerKgInput,
        imageUrl,
        variants: variants.map((v) => ({
          k: v.variant_key,
          p: v.price,
          a: v.is_available,
          m: v.isManualOverride,
        })),
        selectedGrinds,
        tempHot,
        tempIced,
        isPublished,
        isFeatured,
        isActive,
        nameEn,
        descriptionEn,
        slug,
        sku,
        origin,
        roastLevel,
        flavorNotesText,
        badgeLabel,
        isBestSeller,
        displayPriority,
      }),
    [
      productType,
      nameAr,
      categoryId,
      descriptionAr,
      pricePerKgInput,
      imageUrl,
      variants,
      selectedGrinds,
      tempHot,
      tempIced,
      isPublished,
      isFeatured,
      isActive,
      nameEn,
      descriptionEn,
      slug,
      sku,
      origin,
      roastLevel,
      flavorNotesText,
      badgeLabel,
      isBestSeller,
      displayPriority,
    ]
  );

  const isDirty = modalOpen && initialSnapshot !== "" && currentSnapshot !== initialSnapshot;

  // Cleanly strip modal-opening query params while preserving all unrelated params
  const clearModalUrlParams = useCallback(() => {
    const hasModalParams =
      searchParams.has("new") ||
      searchParams.has("newType") ||
      searchParams.has("type") ||
      searchParams.has("edit");
    if (!hasModalParams) return;

    const next = new URLSearchParams(searchParams.toString());
    next.delete("new");
    next.delete("newType");
    next.delete("type");
    next.delete("edit");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const forceCloseModal = useCallback(() => {
    setDiscardConfirmOpen(false);
    setModalOpen(false);
    setEditingId(null);
    setFormError(null);
    setInitialSnapshot("");
    openedViaUrlRef.current = null;
    clearModalUrlParams();
  }, [clearModalUrlParams]);

  const requestCloseModal = useCallback(() => {
    if (saving) return;
    if (isDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    forceCloseModal();
  }, [saving, isDirty, forceCloseModal]);

  const openNewProduct = useCallback(
    (initialType = "beans") => {
      const normalizedType = PRODUCT_TYPES.some((t) => t.value === initialType)
        ? initialType
        : "beans";
      const matchingCat = categories.find((c) =>
        isDrinkProductType(normalizedType)
          ? isDrinkProductType(c.type)
          : !isDrinkProductType(c.type)
      );
      const defaultCatId = matchingCat?.id || categories[0]?.id || "";
      const defaultVars = isDrinkProductType(normalizedType)
        ? buildDrinkVariants()
        : buildCoffeeVariants(0);

      setEditingId(null);
      setShowAdvanced(false);
      setFormError(null);
      setDiscardConfirmOpen(false);
      setProductType(normalizedType);
      setNameAr("");
      setNameEn("");
      setSlug("");
      setSku("");
      setCategoryId(defaultCatId);
      setDescriptionAr("");
      setDescriptionEn("");
      setPricePerKgInput("");
      setImageUrl("");
      setOrigin("");
      setRoastLevel("");
      setFlavorNotesText("");
      setBadgeLabel("");
      setSelectedGrinds(ALL_GRIND_KEYS);
      setTempHot(true);
      setTempIced(false);
      setIsFeatured(false);
      setIsBestSeller(false);
      setIsPublished(true);
      setIsActive(true);
      setDisplayPriority("0");
      setVariants(defaultVars);

      setInitialSnapshot(
        JSON.stringify({
          productType: normalizedType,
          nameAr: "",
          categoryId: defaultCatId,
          descriptionAr: "",
          pricePerKgInput: "",
          imageUrl: "",
          variants: defaultVars.map((v) => ({
            k: v.variant_key,
            p: v.price,
            a: v.is_available,
            m: v.isManualOverride,
          })),
          selectedGrinds: ALL_GRIND_KEYS,
          tempHot: true,
          tempIced: false,
          isPublished: true,
          isFeatured: false,
          isActive: true,
          nameEn: "",
          descriptionEn: "",
          slug: "",
          sku: "",
          origin: "",
          roastLevel: "",
          flavorNotesText: "",
          badgeLabel: "",
          isBestSeller: false,
          displayPriority: "0",
        })
      );
      setModalOpen(true);
    },
    [categories]
  );

  // URL -> Modal synchronization (supports BOTH ?new&type=beans AND ?newType=beans)
  // Does NOT depend on modalOpen, so closing the modal NEVER re-triggers this effect!
  const urlNewTrigger = useMemo(() => {
    const hasNew = searchParams.has("new");
    const newTypeParam = searchParams.get("newType");
    const typeParam = searchParams.get("type");
    if (newTypeParam) return newTypeParam;
    if (hasNew) return typeParam || "beans";
    return null;
  }, [searchParams]);

  // Sync URL ?category= and ?edit= params for direct deep-linking from Admin Categories & Drinks
  const urlCategoryParam = searchParams.get("category");
  const urlEditParam = searchParams.get("edit");
  const openedEditViaUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (urlCategoryParam && categories.some((c) => c.id === urlCategoryParam)) {
      setCategoryFilter(urlCategoryParam);
    }
  }, [urlCategoryParam, categories]);

  useEffect(() => {
    if (!urlEditParam) {
      openedEditViaUrlRef.current = null;
      return;
    }
    if (products.length === 0 || openedEditViaUrlRef.current === urlEditParam) return;
    const match = products.find((p) => p.id === urlEditParam);
    if (match) {
      openedEditViaUrlRef.current = urlEditParam;
      openEditProduct(match);
    }
  }, [urlEditParam, products]);

  useEffect(() => {
    if (!urlNewTrigger) {
      // Browser navigated back to clean URL: close if modal was opened via URL
      if (openedViaUrlRef.current !== null) {
        openedViaUrlRef.current = null;
        setModalOpen(false);
        setDiscardConfirmOpen(false);
      }
      return;
    }

    if (categories.length === 0) return;

    if (openedViaUrlRef.current !== urlNewTrigger) {
      openedViaUrlRef.current = urlNewTrigger;
      openNewProduct(urlNewTrigger);
    }
  }, [urlNewTrigger, categories.length, openNewProduct]);

  // Body scroll lock while any modal is open (always restored on close/unmount)
  const anyModalOpen = modalOpen || Boolean(previewProduct) || Boolean(deleteTarget);
  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [anyModalOpen]);

  // Escape key handler for all modals (properly cleaned up)
  useEffect(() => {
    if (!anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (discardConfirmOpen) {
        setDiscardConfirmOpen(false);
      } else if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      } else if (previewProduct) {
        setPreviewProduct(null);
      } else if (modalOpen) {
        requestCloseModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    anyModalOpen,
    discardConfirmOpen,
    deleteTarget,
    deleting,
    previewProduct,
    modalOpen,
    requestCloseModal,
  ]);

  const parsedKgPrice = Number(pricePerKgInput) || 0;

  // Recalculate ONLY automatic weights when kilogram price changes; preserve manual overrides!
  const handlePricePerKgChange = (nextVal: string) => {
    setPricePerKgInput(nextVal);
    const kg = Number(nextVal);
    if (!Number.isFinite(kg) || kg < 0) return;

    setVariants((prev) =>
      prev.map((v) => {
        if (v.isManualOverride || !v.weight_grams) return v;
        return {
          ...v,
          price: calcWeightPrice(kg, v.weight_grams),
        };
      })
    );
  };

  const handleManualPriceChange = (idx: number, rawPrice: string) => {
    const val = rawPrice === "" ? 0 : Number(rawPrice);
    if (Number.isNaN(val) || val < 0) return;
    setVariants((prev) =>
      prev.map((v, i) =>
        i === idx
          ? {
              ...v,
              price: val,
              isManualOverride: true,
            }
          : v
      )
    );
  };

  const handleResetVariantPrice = (idx: number) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === idx && v.weight_grams
          ? {
              ...v,
              price: calcWeightPrice(parsedKgPrice, v.weight_grams),
              isManualOverride: false,
            }
          : v
      )
    );
  };

  const toggleGrindOption = (key: GrindKey) => {
    setSelectedGrinds((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const openEditProduct = (p: AdminProductRow) => {
    const existingVars = [...(p.product_variants || [])].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
    );

    let nextKgInput = "";
    let mappedVariants: AdminVariant[] = [];

    if (isCoffeeProductType(p.product_type)) {
      const kgVar = existingVars.find(
        (v) => v.weight_grams === 1000 || v.variant_key === "1000g"
      );
      const inferredKg = kgVar ? Number(kgVar.price) : 0;
      nextKgInput = inferredKg > 0 ? String(inferredKg) : "";

      mappedVariants = COFFEE_WEIGHT_TEMPLATES.map((tpl) => {
        const found = existingVars.find(
          (v) => v.variant_key === tpl.key || v.weight_grams === tpl.grams
        );
        if (found) {
          const expected = calcWeightPrice(inferredKg, tpl.grams);
          const isOverride =
            inferredKg > 0 ? Math.abs(Number(found.price) - expected) > 0.01 : true;
          return {
            id: found.id,
            variant_key: found.variant_key,
            label_ar: found.label_ar,
            label_en: found.label_en,
            weight_grams: found.weight_grams ?? tpl.grams,
            price: Number(found.price),
            isManualOverride: isOverride,
            sku: found.sku || "",
            stock_quantity:
              found.stock_quantity !== null && found.stock_quantity !== undefined
                ? String(found.stock_quantity)
                : "",
            track_inventory: Boolean(found.track_inventory),
            variant_type: "weight" as const,
            is_available: found.is_available,
            display_order: tpl.order,
          };
        }
        return {
          variant_key: tpl.key,
          label_ar: tpl.label_ar,
          label_en: tpl.label_en,
          weight_grams: tpl.grams,
          price: calcWeightPrice(inferredKg, tpl.grams),
          isManualOverride: false,
          sku: "",
          stock_quantity: "",
          track_inventory: false,
          variant_type: "weight" as const,
          is_available: false,
          display_order: tpl.order,
        };
      });
    } else {
      mappedVariants = existingVars.map((v, idx) => ({
        id: v.id,
        variant_key: v.variant_key,
        label_ar: v.label_ar,
        label_en: v.label_en,
        weight_grams: v.weight_grams,
        price: Number(v.price),
        isManualOverride: true,
        sku: v.sku || "",
        stock_quantity:
          v.stock_quantity !== null && v.stock_quantity !== undefined
            ? String(v.stock_quantity)
            : "",
        track_inventory: Boolean(v.track_inventory),
        variant_type: v.variant_type || "size",
        is_available: v.is_available,
        display_order: v.display_order ?? idx,
      }));
    }

    const savedGrinds = (p.preparation_recommendations || []).filter((g): g is GrindKey =>
      ALL_GRIND_KEYS.includes(g as GrindKey)
    );
    const nextGrinds = savedGrinds.length > 0 ? savedGrinds : ALL_GRIND_KEYS;
    const temps = p.temperature_options || [];
    const nextTempHot = temps.includes("hot");
    const nextTempIced = temps.includes("iced");
    const nextFlavor = (p.flavor_notes || []).join("، ");
    const nextPriority = String(p.display_priority ?? 0);

    setEditingId(p.id);
    setShowAdvanced(false);
    setFormError(null);
    setDiscardConfirmOpen(false);
    setProductType(p.product_type);
    setNameAr(p.name_ar);
    setNameEn(p.name_en);
    setSlug(p.slug);
    setSku(p.sku || "");
    setCategoryId(p.category_id);
    setDescriptionAr(p.description_ar);
    setDescriptionEn(p.description_en || "");
    setImageUrl(p.image_url);
    setPricePerKgInput(nextKgInput);
    setOrigin(p.origin || "");
    setRoastLevel(p.roast_level || "");
    setFlavorNotesText(nextFlavor);
    setBadgeLabel(p.badge_label || "");
    setSelectedGrinds(nextGrinds);
    setTempHot(nextTempHot);
    setTempIced(nextTempIced);
    setIsFeatured(Boolean(p.is_featured));
    setIsBestSeller(Boolean(p.is_best_seller));
    setIsPublished(Boolean(p.is_published));
    setIsActive(p.is_active !== false);
    setDisplayPriority(nextPriority);
    setVariants(mappedVariants);

    setInitialSnapshot(
      JSON.stringify({
        productType: p.product_type,
        nameAr: p.name_ar,
        categoryId: p.category_id,
        descriptionAr: p.description_ar,
        pricePerKgInput: nextKgInput,
        imageUrl: p.image_url,
        variants: mappedVariants.map((v) => ({
          k: v.variant_key,
          p: v.price,
          a: v.is_available,
          m: v.isManualOverride,
        })),
        selectedGrinds: nextGrinds,
        tempHot: nextTempHot,
        tempIced: nextTempIced,
        isPublished: Boolean(p.is_published),
        isFeatured: Boolean(p.is_featured),
        isActive: p.is_active !== false,
        nameEn: p.name_en,
        descriptionEn: p.description_en || "",
        slug: p.slug,
        sku: p.sku || "",
        origin: p.origin || "",
        roastLevel: p.roast_level || "",
        flavorNotesText: nextFlavor,
        badgeLabel: p.badge_label || "",
        isBestSeller: Boolean(p.is_best_seller),
        displayPriority: nextPriority,
      })
    );
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setFormError(null);
    setNotice(null);

    try {
      if (!nameAr.trim()) {
        throw new Error("يرجى إدخال اسم المنتج.");
      }
      if (!categoryId) {
        throw new Error("يرجى اختيار تصنيف للمنتج.");
      }
      if (!descriptionAr.trim()) {
        throw new Error("يرجى إدخال وصف مختصر للمنتج.");
      }
      if (imageUrl.startsWith("blob:")) {
        throw new Error("يرجى انتظار اكتمال رفع الصورة قبل الحفظ.");
      }

      const activeVariants = variants.filter((v) => v.is_available);
      if (activeVariants.length === 0) {
        throw new Error("يرجى تفعيل وزن أو حجم واحد على الأقل.");
      }

      for (const v of activeVariants) {
        if (!Number.isFinite(v.price) || v.price <= 0) {
          throw new Error(`يرجى إدخال سعر صحيح أكبر من صفر للخيار (${v.label_ar}).`);
        }
        if (
          isCoffeeProductType(productType) &&
          v.weight_grams !== null &&
          v.weight_grams < MIN_PACKAGE_GRAMS
        ) {
          throw new Error(`الحد الأدنى لوزن عبوة القهوة هو ${MIN_PACKAGE_GRAMS} جرام.`);
        }
      }

      // Preserve existing disabled variants when editing so they update to is_available=false cleanly
      const variantsToPersist = variants.filter((v) => v.is_available || Boolean(v.id));

      const temps: string[] = [];
      if (isDrinkProductType(productType)) {
        if (tempHot) temps.push("hot");
        if (tempIced) temps.push("iced");
      }

      const flavorNotes = flavorNotesText
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const finalImageUrl = imageUrl.trim() || "/images/products/drs-special-blend.jpg";

      const productPayload = {
        name_ar: nameAr.trim(),
        name_en: nameEn.trim() || nameAr.trim(),
        slug: slug.trim() || nameEn.trim() || nameAr.trim(),
        sku: sku.trim() || null,
        product_type: productType,
        category_id: categoryId,
        description_ar: descriptionAr.trim(),
        description_en: descriptionEn.trim() || null,
        image_url: finalImageUrl,
        origin: origin.trim() || null,
        roast_level: roastLevel.trim() || null,
        flavor_notes: flavorNotes,
        preparation_recommendations: isCoffeeProductType(productType) ? selectedGrinds : [],
        temperature_options: temps,
        badge_label: badgeLabel.trim() || null,
        is_featured: isFeatured,
        is_best_seller: isBestSeller,
        is_published: isPublished,
        is_active: isActive,
        display_priority: Number(displayPriority) || 0,
      };

      const mappedVariants = variantsToPersist.map((v, idx) => ({
        id: v.id,
        variant_key: v.variant_key,
        label_ar: v.label_ar,
        label_en: v.label_en,
        weight_grams: v.weight_grams,
        price: roundMoney(v.price),
        sku: v.sku || null,
        stock_quantity: v.stock_quantity === "" ? null : Number(v.stock_quantity),
        track_inventory: v.stock_quantity !== "",
        variant_type: v.variant_type,
        is_available: v.is_available,
        display_order: idx,
      }));

      const res = await fetch("/api/admin/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId
            ? {
                type: "update_product",
                productId: editingId,
                product: productPayload,
                variants: mappedVariants,
              }
            : { ...productPayload, variants: mappedVariants }
        ),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل حفظ المنتج.");

      const wasEditing = Boolean(editingId);
      forceCloseModal();
      setNotice({
        type: "ok",
        text: wasEditing
          ? "تم حفظ تعديلات المنتج بنجاح."
          : "تم إنشاء المنتج وحفظه في المتجر بنجاح.",
      });
      await loadData();
    } catch (err: unknown) {
      // Preserve all entered form data on failure and display clear error inside the modal
      setFormError(err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ.");
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (productId: string, field: string, value: boolean) => {
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "toggle_product", productId, field, value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل تحديث حالة المنتج.");
      setNotice({ type: "ok", text: "تم تحديث حالة المنتج بنجاح." });
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "خطأ أثناء التحديث." });
    }
  };

  const handleDuplicate = async (sourceProductId: string) => {
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", sourceProductId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل نسخ المنتج.");
      setNotice({ type: "ok", text: "تم إنشاء نسخة من المنتج بنجاح (كمسودة غير منشورة)." });
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "خطأ أثناء النسخ." });
    }
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "فشل حذف المنتج.");
      setDeleteTarget(null);
      setNotice({ type: "ok", text: data.message || "تم حذف المنتج بنجاح." });
      await loadData();
    } catch (err: unknown) {
      setNotice({ type: "err", text: err instanceof Error ? err.message : "فشل حذف المنتج." });
    } finally {
      setDeleting(false);
    }
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (categoryFilter !== "all") {
      list = list.filter((p) => p.category_id === categoryFilter);
    }
    if (typeFilter !== "all") {
      list = list.filter((p) =>
        typeFilter === "drinks"
          ? isDrinkProductType(p.product_type)
          : typeFilter === "beans"
          ? isCoffeeProductType(p.product_type)
          : p.product_type === typeFilter
      );
    }
    if (statusFilter === "published") {
      list = list.filter((p) => p.is_published && p.is_active !== false);
    }
    if (statusFilter === "draft") {
      list = list.filter((p) => !p.is_published || p.is_active === false);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name_ar.toLowerCase().includes(q) ||
          p.name_en.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
      );
    }
    if (sortBy === "name") list.sort((a, b) => a.name_ar.localeCompare(b.name_ar, "ar"));
    if (sortBy === "priority") {
      list.sort((a, b) => (b.display_priority ?? 0) - (a.display_priority ?? 0));
    }
    return list;
  }, [products, categoryFilter, typeFilter, statusFilter, search, sortBy]);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name_ar])), [categories]);

  const enabledFormVariants = useMemo(
    () => variants.filter((v) => v.is_available),
    [variants]
  );

  const hasActiveFilters =
    search.trim() !== "" ||
    categoryFilter !== "all" ||
    typeFilter !== "all" ||
    statusFilter !== "all";

  return (
    <AdminShell
      title="إدارة المنتجات والأسعار"
      subtitle="أضف وعدّل وأدر منتجات المتجر والأوزان والأسعار وخيارات الطحن بوضوح وأمان كامل."
      actions={
        <button
          type="button"
          onClick={() => openNewProduct("beans")}
          data-testid="new-product-btn"
          className="px-5 py-3 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-sm font-bold shadow-warm-xs transition-colors cursor-pointer"
        >
          + إضافة منتج جديد
        </button>
      }
    >
      {notice && (
        <div
          role="status"
          className={`mb-6 p-4 rounded-xl text-sm font-semibold border flex items-center justify-between gap-3 ${
            notice.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="إغلاق الإشعار"
            className="text-base font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7] mb-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم المنتج..."
            className="px-4 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm text-[#2D1D13]"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="تصفية حسب التصنيف"
            className="px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm font-semibold text-[#2D1D13]"
          >
            <option value="all">كل التصنيفات</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="تصفية حسب النوع"
            className="px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm font-semibold text-[#2D1D13]"
          >
            <option value="all">كل الأنواع</option>
            <option value="beans">حبوب قهوة وبن معبأ</option>
            <option value="drinks">مشروبات جاهزة</option>
            <option value="addons">إضافات وملحقات</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="تصفية حسب الإتاحة"
            className="px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm font-semibold text-[#2D1D13]"
          >
            <option value="all">كل الحالات</option>
            <option value="published">متاح ومنشور</option>
            <option value="draft">مخفي أو موقوف</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="ترتيب المنتجات"
            className="px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm font-semibold text-[#2D1D13]"
          >
            <option value="priority">الترتيب حسب الأولوية</option>
            <option value="name">الترتيب الأبجدي</option>
          </select>
        </div>
        <div className="flex items-center justify-between text-xs text-[#594536]">
          <span>
            المعروض: <strong className="text-[#2D1D13]">{filteredProducts.length}</strong> من أصل{" "}
            <strong className="text-[#2D1D13]">{products.length}</strong> منتج
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setTypeFilter("all");
                setStatusFilter("all");
              }}
              className="font-bold text-[#765333] hover:text-[#A87545] underline cursor-pointer"
            >
              مسح الفلاتر
            </button>
          )}
        </div>
      </div>

      {/* Product Listing */}
      {loading ? (
        <div className="p-12 text-center text-base text-[#594536]">جاري تحميل المنتجات...</div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white border border-[#D8C1A7] space-y-3">
          <p className="text-base font-bold text-[#2D1D13]">
            {hasActiveFilters
              ? "لا توجد منتجات مطابقة لخيارات البحث والتصفية الحالية."
              : "لا توجد منتجات مضافة بعد."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setTypeFilter("all");
                setStatusFilter("all");
              }}
              className="px-4 py-2 rounded-xl bg-[#F5E8DA] hover:bg-[#765333] text-[#2D1D13] hover:text-[#FAF6F0] text-sm font-bold transition-colors cursor-pointer"
            >
              عرض جميع المنتجات
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openNewProduct("beans")}
              className="px-5 py-2.5 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-sm font-bold cursor-pointer"
            >
              + إضافة أول منتج
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredProducts.map((p) => {
            const priceRange = getPriceRangeLabel(p.product_variants);
            const isLive = p.is_published && p.is_active !== false;

            return (
              <div
                key={p.id}
                data-testid={`product-card-${p.slug}`}
                className="p-5 rounded-2xl bg-white border border-[#D8C1A7] shadow-warm-xs hover:border-[#A87545] transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {/* Complete image preserved with object-contain */}
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-[#FAF6F0] shrink-0 border border-[#E2CFBC] p-1">
                    <Image
                      src={p.image_url}
                      alt={p.name_ar}
                      fill
                      sizes="96px"
                      className="object-contain p-1"
                      unoptimized={p.image_url.startsWith("http")}
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-[#2D1D13] truncate">
                          {p.name_ar}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#594536]">
                          {catMap.get(p.category_id) || "بدون تصنيف"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.is_featured && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#A87545]/15 text-[#765333]">
                            مميز
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            isLive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {isLive ? "متاح" : "مخفي"}
                        </span>
                      </div>
                    </div>

                    {priceRange && (
                      <div className="text-xs sm:text-sm font-extrabold text-[#765333]">
                        نطاق السعر: {priceRange}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {[...(p.product_variants || [])]
                        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
                        .map((v) => (
                          <span
                            key={v.id}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                              v.is_available
                                ? "bg-[#FAF6F0] border-[#D8C1A7] text-[#2D1D13]"
                                : "bg-gray-100 border-gray-200 text-gray-400 line-through"
                            }`}
                          >
                            {v.variant_key}: {formatPrice(Number(v.price))}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F5E8DA] text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={() => openEditProduct(p)}
                    data-testid={`edit-product-${p.slug}`}
                    className="px-3.5 py-2 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] font-bold transition-colors cursor-pointer"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewProduct(p)}
                    className="px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] hover:bg-[#F5E8DA] text-[#2D1D13] font-semibold transition-colors cursor-pointer"
                  >
                    معاينة
                  </button>
                  <button
                    type="button"
                    onClick={() => quickToggle(p.id, "is_published", !p.is_published)}
                    className="px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] hover:bg-[#F5E8DA] text-[#2D1D13] font-semibold transition-colors cursor-pointer"
                  >
                    {p.is_published ? "إخفاء" : "نشر"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(p.id)}
                    className="px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] hover:bg-[#F5E8DA] text-[#594536] font-semibold transition-colors cursor-pointer"
                  >
                    نسخ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    data-testid={`delete-product-${p.slug}`}
                    className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 font-semibold transition-colors cursor-pointer mr-auto"
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* REBUILT ADD / EDIT PRODUCT MODAL (Fixed Lifecycle + URL Sync + RTL)   */}
      {/* ===================================================================== */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          data-testid="product-form-modal"
          onClick={requestCloseModal}
          className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 lg:p-6 bg-black/65 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF6F0] sm:rounded-2xl border border-[#D8C1A7] w-full max-w-3xl h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col shadow-2xl text-right overflow-hidden"
          >
            {/* Sticky Modal Header */}
            <div className="shrink-0 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-white border-b border-[#D8C1A7]">
              <div>
                <h2
                  id="product-modal-title"
                  className="text-lg sm:text-xl font-extrabold text-[#2D1D13]"
                >
                  {editingId ? "تعديل المنتج والأسعار" : "إضافة منتج جديد"}
                </h2>
                <p className="text-xs sm:text-sm text-[#594536] mt-0.5">
                  {editingId
                    ? "عدّل بيانات المنتج أو الأسعار أو الإتاحة — لن يتم إنشاء نسخة مكررة."
                    : "أدخل البيانات الأساسية وسعر الكيلو ليتم حساب جميع الأوزان تلقائياً."}
                </p>
              </div>
              <button
                type="button"
                onClick={requestCloseModal}
                data-testid="modal-close-x"
                aria-label="إغلاق النافذة"
                className="w-10 h-10 rounded-xl bg-[#FAF6F0] hover:bg-[#F5E8DA] border border-[#D8C1A7] text-[#2D1D13] text-xl font-bold flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Single Internal Scroll Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-6">
              {formError && (
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-700"
                >
                  {formError}
                </div>
              )}

              {/* Section 1: Basic Information */}
              <section className="space-y-4 p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7]">
                <h3 className="text-base font-bold text-[#2D1D13]">1. المعلومات الأساسية</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#2D1D13] mb-1.5">
                      اسم المنتج *
                    </label>
                    <input
                      required
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                      placeholder="مثال: بن كولومبي سوبريمو"
                      data-testid="product-name-ar-input"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm sm:text-base text-[#2D1D13]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#2D1D13] mb-1.5">
                      التصنيف *
                    </label>
                    <select
                      required
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      data-testid="product-category-select"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm sm:text-base text-[#2D1D13]"
                    >
                      <option value="">-- اختر التصنيف --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name_ar}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#2D1D13] mb-1.5">
                    وصف مختصر *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={descriptionAr}
                    onChange={(e) => setDescriptionAr(e.target.value)}
                    placeholder="وصف موجز وجذاب لنكهة الصنف وطابعه..."
                    data-testid="product-description-input"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm text-[#2D1D13]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#2D1D13] mb-1.5">
                      نوع المنتج
                    </label>
                    <select
                      value={productType}
                      onChange={(e) => {
                        const next = e.target.value;
                        setProductType(next);
                        if (!editingId) {
                          setVariants(
                            isDrinkProductType(next)
                              ? buildDrinkVariants()
                              : buildCoffeeVariants(parsedKgPrice)
                          );
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm text-[#2D1D13]"
                    >
                      {PRODUCT_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isCoffeeProductType(productType) && (
                    <div>
                      <label className="block text-sm font-bold text-[#2D1D13] mb-1.5">
                        سعر الكيلو (ج.م) *
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={pricePerKgInput}
                        onChange={(e) => handlePricePerKgChange(e.target.value)}
                        placeholder="مثال: 800"
                        data-testid="price-per-kg-input"
                        className="w-full px-4 py-2.5 rounded-xl border-2 border-[#A87545] bg-[#FAF6F0] text-base font-black text-[#765333]"
                      />
                    </div>
                  )}
                </div>
              </section>

              {/* Section 2: Product Image (Complete Image Preserved, object-contain) */}
              <section className="p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7]">
                <ProductImageUploader
                  value={imageUrl}
                  onChange={setImageUrl}
                  label="2. صورة المنتج (تُعرض كاملة بدون قص)"
                />
              </section>

              {/* Section 3: Weight Options & Dynamic Kilogram Pricing */}
              <section className="space-y-4 p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7]">
                <div>
                  <h3 className="text-base font-bold text-[#2D1D13]">
                    {isCoffeeProductType(productType)
                      ? "3. الأوزان والأسعار (محسوبة من سعر الكيلو وقابلة للتعديل)"
                      : "3. الأحجام والأسعار"}
                  </h3>
                  {isCoffeeProductType(productType) && (
                    <p className="text-xs sm:text-sm text-[#594536] mt-0.5">
                      فعّل الأوزان المتاحة فقط. تعديل أي سعر يدوياً يحميه من التغيير عند تحديث سعر الكيلو، ويمكنك استرجاع السعر المحسوب في أي وقت.
                    </p>
                  )}
                </div>

                {isDrinkProductType(productType) && (
                  <div className="flex items-center gap-6 p-3 rounded-xl bg-[#FAF6F0] border border-[#E2CFBC] text-sm font-semibold">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tempHot}
                        onChange={(e) => setTempHot(e.target.checked)}
                      />
                      <span>ساخن (Hot)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tempIced}
                        onChange={(e) => setTempIced(e.target.checked)}
                      />
                      <span>مثلج (Iced)</span>
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {variants.map((v, idx) => {
                    const autoPrice = calcWeightPrice(parsedKgPrice, v.weight_grams);
                    const isCoffeeVar =
                      isCoffeeProductType(productType) && Boolean(v.weight_grams);

                    return (
                      <div
                        key={v.variant_key + idx}
                        data-testid={`weight-card-${v.variant_key}`}
                        className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                          v.is_available
                            ? "bg-[#FAF6F0] border-[#D8C1A7]"
                            : "bg-gray-50 border-gray-200 opacity-65"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-sm font-bold text-[#2D1D13] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={v.is_available}
                              onChange={(e) =>
                                setVariants((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { ...item, is_available: e.target.checked }
                                      : item
                                  )
                                )
                              }
                              data-testid={`toggle-weight-${v.variant_key}`}
                              className="w-4 h-4 accent-[#765333]"
                            />
                            <span>{v.label_ar}</span>
                          </label>

                          {isCoffeeVar && v.is_available && (
                            <span
                              data-testid={`price-mode-${v.variant_key}`}
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                v.isManualOverride
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {v.isManualOverride ? "معدّل يدوياً" : "تلقائي"}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            disabled={!v.is_available}
                            value={v.price === 0 ? "" : v.price}
                            onChange={(e) => handleManualPriceChange(idx, e.target.value)}
                            placeholder="السعر"
                            data-testid={`weight-price-${v.variant_key}`}
                            className="flex-1 px-3 py-2 rounded-xl border border-[#D8C1A7] bg-white text-sm font-bold text-[#2D1D13] disabled:bg-gray-100"
                          />
                          <span className="text-xs font-bold text-[#594536]">ج.م</span>
                        </div>

                        {isCoffeeVar &&
                          v.is_available &&
                          v.isManualOverride &&
                          parsedKgPrice > 0 && (
                            <button
                              type="button"
                              onClick={() => handleResetVariantPrice(idx)}
                              data-testid={`reset-weight-${v.variant_key}`}
                              className="text-xs font-bold text-[#765333] hover:text-[#A87545] underline cursor-pointer"
                            >
                              إعادة السعر المحسوب ({formatPrice(autoPrice)})
                            </button>
                          )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Section 4: Grinding Options (for Coffee Products) */}
              {isCoffeeProductType(productType) && (
                <section className="space-y-3 p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7]">
                  <div>
                    <h3 className="text-base font-bold text-[#2D1D13]">4. خيارات الطحن المتاحة</h3>
                    <p className="text-xs sm:text-sm text-[#594536] mt-0.5">
                      حدد درجات الطحن المناسبة لهذا الصنف (مفعّلة جميعها افتراضياً).
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {GRIND_OPTIONS.map((g) => {
                      const active = selectedGrinds.includes(g.key);
                      return (
                        <label
                          key={g.key}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                            active
                              ? "bg-[#FAF6F0] border-[#765333] text-[#2D1D13]"
                              : "bg-white border-[#E2CFBC] text-[#594536] opacity-70"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleGrindOption(g.key)}
                            className="mt-0.5 w-4 h-4 accent-[#765333]"
                          />
                          <div>
                            <div className="font-bold">{g.shortLabelAr}</div>
                            <div className="text-[11px] text-[#594536] font-normal">
                              {g.labelEn}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Section 5: Publishing & Availability */}
              <section className="p-4 sm:p-5 rounded-2xl bg-white border border-[#D8C1A7] flex flex-wrap items-center gap-6 text-sm font-bold text-[#2D1D13]">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#765333]"
                  />
                  <span>متاح ومنشور في المتجر</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#765333]"
                  />
                  <span>منتج مميز في الصفحة الرئيسية</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#765333]"
                  />
                  <span>المنتج نشط</span>
                </label>
              </section>

              {/* Collapsible Advanced Settings */}
              <section className="rounded-2xl border border-[#D8C1A7] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((prev) => !prev)}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-sm font-bold text-[#2D1D13] hover:bg-[#FAF6F0] transition-colors cursor-pointer"
                >
                  <span>إعدادات متقدمة (الاسم الإنجليزي، التحميص، المنشأ، الشارات)</span>
                  <span>{showAdvanced ? "▲" : "▼"}</span>
                </button>

                {showAdvanced && (
                  <div className="p-5 pt-2 border-t border-[#F5E8DA] space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold mb-1">الاسم بالإنجليزية</label>
                        <input
                          dir="ltr"
                          value={nameEn}
                          onChange={(e) => setNameEn(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          الرابط المختصر (Slug)
                        </label>
                        <input
                          dir="ltr"
                          value={slug}
                          onChange={(e) => setSlug(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">درجة التحميص</label>
                        <input
                          value={roastLevel}
                          onChange={(e) => setRoastLevel(e.target.value)}
                          placeholder="تحميص متوسط"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">بلد المنشأ</label>
                        <input
                          value={origin}
                          onChange={(e) => setOrigin(e.target.value)}
                          placeholder="كولومبيا / البرازيل"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          إيحاءات النكهة (مفصولة بفاصلة)
                        </label>
                        <input
                          value={flavorNotesText}
                          onChange={(e) => setFlavorNotesText(e.target.value)}
                          placeholder="شوكولاتة، مكسرات"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          شارة اختيارية (Badge)
                        </label>
                        <input
                          value={badgeLabel}
                          onChange={(e) => setBadgeLabel(e.target.value)}
                          placeholder="توقيع الدكتور"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">كود المنتج (SKU)</label>
                        <input
                          dir="ltr"
                          value={sku}
                          onChange={(e) => setSku(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">أولوية العرض</label>
                        <input
                          type="number"
                          value={displayPriority}
                          onChange={(e) => setDisplayPriority(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-sm"
                        />
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isBestSeller}
                        onChange={(e) => setIsBestSeller(e.target.checked)}
                      />
                      <span>الأكثر مبيعاً</span>
                    </label>
                  </div>
                )}
              </section>

              {/* Section 6: Pre-Save Review Summary */}
              <section
                data-testid="product-review-summary"
                className="p-4 sm:p-5 rounded-2xl bg-[#F5E8DA]/60 border border-[#D8C1A7] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#2D1D13]">
                    ملخص المراجعة قبل الحفظ
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      isPublished && isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {isPublished && isActive ? "متاح ومنشور" : "مخفي / مسودة"}
                  </span>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="relative w-16 h-16 rounded-xl bg-white border border-[#D8C1A7] overflow-hidden shrink-0">
                    <Image
                      src={imageUrl || "/images/products/drs-special-blend.jpg"}
                      alt={nameAr || "معاينة المنتج"}
                      fill
                      sizes="64px"
                      className="object-contain p-1"
                      unoptimized={(imageUrl || "").startsWith("http")}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5 text-xs sm:text-sm">
                    <div className="font-bold text-[#2D1D13]">
                      {nameAr.trim() || "لم يتم إدخال اسم المنتج بعد"}
                    </div>
                    <div className="text-[#594536]">
                      التصنيف: <strong className="text-[#2D1D13]">{catMap.get(categoryId) || "—"}</strong>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {enabledFormVariants.length > 0 ? (
                        enabledFormVariants.map((v) => (
                          <span
                            key={v.variant_key}
                            className="px-2 py-0.5 rounded-lg bg-white border border-[#D8C1A7] text-xs font-bold text-[#2D1D13]"
                          >
                            {v.label_ar}: {v.price > 0 ? formatPrice(v.price) : "غير محدد"}
                          </span>
                        ))
                      ) : (
                        <span className="text-red-700 font-semibold">لا يوجد أوزان مفعّلة</span>
                      )}
                    </div>
                    {isCoffeeProductType(productType) && (
                      <div className="text-xs text-[#594536]">
                        الطحن:{" "}
                        {selectedGrinds
                          .map((k) => GRIND_OPTIONS.find((g) => g.key === k)?.shortLabelAr || k)
                          .join(" • ")}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Sticky Modal Footer Actions */}
            <div className="shrink-0 px-5 sm:px-7 py-4 bg-white border-t border-[#D8C1A7] flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                data-testid="save-product-btn"
                className="flex-1 min-h-[48px] py-3 px-6 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] font-bold text-sm sm:text-base shadow-warm-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "حفظ ونشر المنتج"}
              </button>
              <button
                type="button"
                onClick={requestCloseModal}
                disabled={saving}
                data-testid="modal-cancel-btn"
                className="min-h-[48px] py-3 px-5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] hover:bg-[#F5E8DA] text-[#2D1D13] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* UNSAVED CHANGES CONFIRMATION DIALOG                                   */}
      {/* ===================================================================== */}
      {discardConfirmOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="discard-dialog-title"
          data-testid="unsaved-changes-dialog"
          onClick={() => setDiscardConfirmOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#D8C1A7] max-w-md w-full p-6 shadow-2xl space-y-4 text-right"
          >
            <h3 id="discard-dialog-title" className="text-lg font-extrabold text-[#2D1D13]">
              هل تريد تجاهل التغييرات غير المحفوظة؟
            </h3>
            <p className="text-sm text-[#594536] leading-relaxed">
              لقد قمت بإدخال بيانات جديدة أو تعديلات في النموذج لم يتم حفظها بعد. إذا أغلقت النافذة الآن ستُفقد هذه التغييرات.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDiscardConfirmOpen(false)}
                data-testid="continue-editing-btn"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-sm font-bold transition-colors cursor-pointer"
              >
                متابعة التعديل
              </button>
              <button
                type="button"
                onClick={forceCloseModal}
                data-testid="discard-changes-btn"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-bold transition-colors cursor-pointer"
              >
                تجاهل التغييرات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SAFE DELETE / ARCHIVE CONFIRMATION MODAL                              */}
      {/* ===================================================================== */}
      {deleteTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          data-testid="delete-confirm-dialog"
          onClick={() => !deleting && setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#D8C1A7] max-w-md w-full p-6 shadow-2xl space-y-4 text-right"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 id="delete-dialog-title" className="text-lg font-extrabold text-[#2D1D13]">
                تأكيد حذف المنتج
              </h3>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-[#F5E8DA] text-lg font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
            <p className="text-sm text-[#2D1D13] leading-relaxed">
              هل أنت متأكد من حذف المنتج{" "}
              <strong className="text-[#765333]">&laquo;{deleteTarget.name_ar}&raquo;</strong>؟
            </p>
            <p className="text-xs sm:text-sm text-[#594536] bg-[#FAF6F0] border border-[#E2CFBC] rounded-xl p-3 leading-relaxed">
              سيتم إزالة المنتج من واجهة المتجر للعملاء. وفي حال ارتباطه بطلبات سابقة، سيقوم النظام بأرشفته وإخفائه تلقائياً حفاظاً على سجل الطلبات التاريخية.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteProduct}
                data-testid="confirm-delete-btn"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {deleting ? "جاري التنفيذ..." : "تأكيد الحذف"}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] hover:bg-[#F5E8DA] text-[#2D1D13] text-sm font-bold transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PRODUCT PREVIEW MODAL (object-contain, Escape + Backdrop Close)       */}
      {/* ===================================================================== */}
      {previewProduct && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setPreviewProduct(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#D8C1A7] max-w-md w-full p-6 shadow-2xl space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#A87545]">معاينة المنتج</span>
              <button
                type="button"
                onClick={() => setPreviewProduct(null)}
                aria-label="إغلاق المعاينة"
                className="w-8 h-8 rounded-lg hover:bg-[#F5E8DA] text-lg font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="relative h-60 rounded-xl overflow-hidden bg-[#FAF6F0] border border-[#E2CFBC]">
              <Image
                src={previewProduct.image_url}
                alt={previewProduct.name_ar}
                fill
                sizes="(max-width: 768px) 100vw, 420px"
                className="object-contain p-2"
                unoptimized={previewProduct.image_url.startsWith("http")}
              />
            </div>
            <h3 className="text-xl font-bold text-[#2D1D13]">{previewProduct.name_ar}</h3>
            <p className="text-sm text-[#594536]">{previewProduct.description_ar}</p>
            <div className="flex flex-wrap gap-2">
              {(previewProduct.product_variants || [])
                .filter((v) => v.is_available)
                .map((v) => (
                  <span
                    key={v.id}
                    className="px-3 py-1 rounded-lg bg-[#F5E8DA] text-xs font-bold text-[#2D1D13]"
                  >
                    {v.label_ar}: {formatPrice(Number(v.price))}
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-base">جاري التحميل...</div>}>
      <AdminProductsManager />
    </Suspense>
  );
}

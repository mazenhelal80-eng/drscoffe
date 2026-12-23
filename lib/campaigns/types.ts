// ==============================================================================
// DR's Coffee — Phase 3 Smart Campaigns & Customer Segmentation Types
// File: lib/campaigns/types.ts
// ==============================================================================

export type CampaignGoal =
  | "new_offer"
  | "returning_customers"
  | "offer_reminder"
  | "new_product"
  | "increase_visits"
  | "reactivate_inactive"
  | "seasonal"
  | "custom";

export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "queued"
  | "sending"
  | "completed"
  | "partially_failed"
  | "failed"
  | "cancelled";

export type SegmentKey =
  | "all_registered"
  | "active_push"
  | "without_push"
  | "revoked_or_expired_push"
  | "new_customers"
  | "returning_customers"
  | "with_orders"
  | "without_orders"
  | "inactive_recent"
  | "used_welcome_coupon"
  | "unused_or_expired_welcome_coupon";

export type SegmentLogic = "AND" | "OR";

export interface SegmentRule {
  segment: SegmentKey;
  days?: number;
}

export interface SegmentDefinition {
  key: SegmentKey;
  labelAr: string;
  descriptionAr: string;
  supportsDays?: boolean;
  defaultDays?: number;
}

export const SEGMENT_DEFINITIONS: SegmentDefinition[] = [
  {
    key: "all_registered",
    labelAr: "جميع العملاء المسجلين",
    descriptionAr: "كل عميل أكمل التسجيل وحسابه نشط في قاعدة البيانات.",
  },
  {
    key: "active_push",
    labelAr: "العملاء المفعلون للإشعارات",
    descriptionAr: "عملاء لديهم اشتراك إشعارات نشط واحد على الأقل.",
  },
  {
    key: "without_push",
    labelAr: "غير المشتركين في Push",
    descriptionAr: "عملاء مسجلون لا يملكون اشتراك Push نشطاً (لم يفعّلوا الإذن أو انتهى اشتراكهم).",
  },
  {
    key: "revoked_or_expired_push",
    labelAr: "أوقفوا أو انتهت إشعاراتهم",
    descriptionAr: "عملاء سبق اشتراكهم لكن أوقفوا الإذن أو انتهت صلاحية اشتراك أجهزتهم.",
  },
  {
    key: "new_customers",
    labelAr: "العملاء الجدد",
    descriptionAr: "العملاء الذين سجلوا خلال آخر 14 يوماً (أو الفترة المحددة).",
    supportsDays: true,
    defaultDays: 14,
  },
  {
    key: "returning_customers",
    labelAr: "العملاء العائدون",
    descriptionAr: "عملاء لديهم أكثر من طلب مؤكد أو عادوا لتصفح المتجر مجدداً.",
  },
  {
    key: "with_orders",
    labelAr: "عملاء لديهم طلبات",
    descriptionAr: "عملاء أتمّوا طلباً واحداً على الأقل (باستثناء الطلبات الملغاة).",
  },
  {
    key: "without_orders",
    labelAr: "مسجلون بدون طلبات بعد",
    descriptionAr: "عملاء سجلوا بياناتهم ولم يطلبوا بعد — فرصة مثالية لتحويلهم لأول طلب.",
  },
  {
    key: "inactive_recent",
    labelAr: "عملاء لم يعودوا مؤخراً",
    descriptionAr: "عملاء لم يطلبوا ولم يسجلوا زيارة خلال آخر 30 يوماً.",
    supportsDays: true,
    defaultDays: 30,
  },
  {
    key: "used_welcome_coupon",
    labelAr: "استخدموا كوبون الترحيب",
    descriptionAr: "عملاء استخدموا خصم الترحيب 15% في طلب سابق.",
  },
  {
    key: "unused_or_expired_welcome_coupon",
    labelAr: "كوبون الترحيب غير مستخدم أو منتهي",
    descriptionAr: "عملاء لم يستفيدوا من كوبون الترحيب بعد أو انتهت صلاحيته.",
  },
];

export const CAMPAIGN_GOALS: Array<{
  key: CampaignGoal;
  labelAr: string;
  descriptionAr: string;
  recommendedSegments: SegmentKey[];
}> = [
  {
    key: "new_offer",
    labelAr: "إعلان عرض جديد",
    descriptionAr: "إبلاغ العملاء بعرض أو خصم جديد متاح الآن في المتجر.",
    recommendedSegments: ["all_registered"],
  },
  {
    key: "returning_customers",
    labelAr: "جذب العملاء العائدين",
    descriptionAr: "مكافأة أو تذكير العملاء الذين اعتادوا الشراء من Doctor's Coffee.",
    recommendedSegments: ["returning_customers"],
  },
  {
    key: "offer_reminder",
    labelAr: "تذكير بعرض صالح",
    descriptionAr: "تذكير لطيف للعملاء الذين لم يستخدموا كوبون الترحيب أو العرض الجاري.",
    recommendedSegments: ["unused_or_expired_welcome_coupon", "without_orders"],
  },
  {
    key: "new_product",
    labelAr: "إطلاق منتج جديد",
    descriptionAr: "تقديم توليفة بن أو مشروب جديد لأكثر العملاء تفاعلاً.",
    recommendedSegments: ["with_orders"],
  },
  {
    key: "increase_visits",
    labelAr: "زيادة الزيارات للمتجر",
    descriptionAr: "تشجيع العملاء على تصفح قائمة البن والمشروبات الطازجة.",
    recommendedSegments: ["all_registered"],
  },
  {
    key: "reactivate_inactive",
    labelAr: "إعادة تنشيط العملاء غير النشطين",
    descriptionAr: "استعادة العملاء الذين لم يعودوا للمتجر منذ فترة.",
    recommendedSegments: ["inactive_recent"],
  },
  {
    key: "seasonal",
    labelAr: "رسالة موسمية",
    descriptionAr: "تهنئة موسمية أو عرض خاص بمناسبة قريبة.",
    recommendedSegments: ["all_registered"],
  },
  {
    key: "custom",
    labelAr: "إشعار مخصص",
    descriptionAr: "رسالة مخصصة بالكامل لجمهور تختاره بنفسك.",
    recommendedSegments: ["all_registered"],
  },
];

export const CAMPAIGN_STATUS_META: Record<
  CampaignStatus,
  { labelAr: string; badgeClass: string }
> = {
  draft: { labelAr: "مسودة", badgeClass: "bg-stone-100 text-stone-700 border-stone-200" },
  scheduled: { labelAr: "مجدولة", badgeClass: "bg-sky-50 text-sky-800 border-sky-200" },
  queued: { labelAr: "في الانتظار", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
  sending: { labelAr: "جاري الإرسال", badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  completed: { labelAr: "مكتملة", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  partially_failed: { labelAr: "مكتملة جزئياً", badgeClass: "bg-amber-50 text-amber-900 border-amber-300" },
  failed: { labelAr: "فشلت", badgeClass: "bg-red-50 text-red-700 border-red-200" },
  cancelled: { labelAr: "ملغاة", badgeClass: "bg-stone-200 text-stone-700 border-stone-300" },
};

export interface AudiencePreviewResult {
  totalRegisteredCustomers: number;
  totalActivePushCustomers: number;
  totalWithoutPushCustomers: number;
  totalRevokedOrExpiredCustomers: number;
  matchedCustomersCount: number;
  eligiblePushCustomersCount: number;
  expectedDevicesCount: number;
  excludedCount: number;
  exclusionReasons: {
    noActivePush: number;
    revokedOrExpiredPush: number;
  };
  sampleCustomers: Array<{
    id: string;
    fullName: string;
    maskedPhone: string;
    activeDevices: number;
    pushStatus: "active" | "revoked_or_expired" | "not_subscribed";
  }>;
}

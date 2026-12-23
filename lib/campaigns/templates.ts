// ==============================================================================
// DR's Coffee — Campaign Templates & Rule-Based Smart Suggestions
// File: lib/campaigns/templates.ts
// NOTE: Suggestions are deterministic rule-based heuristics tailored to Doctor's
// Coffee goals and real performance metrics — NOT an external AI/LLM service.
// ==============================================================================

import type { CampaignGoal, SegmentKey } from "@/lib/campaigns/types";

export interface CampaignTemplate {
  id: string;
  nameAr: string;
  goal: CampaignGoal;
  title: string;
  body: string;
  targetUrl: string;
  ctaLabel: string;
  recommendedSegments: SegmentKey[];
}

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "tpl-new-product",
    nameAr: "إطلاق منتج جديد",
    goal: "new_product",
    title: "توليفة جديدة وصلت المحمصة ☕",
    body: "جرّب أحدث تحميصة طازجة من Doctor's Coffee اليوم واطلبها مباشرة لحد باب البيت.",
    targetUrl: "/shop",
    ctaLabel: "اكتشف التوليفة الجديدة",
    recommendedSegments: ["with_orders", "active_push"],
  },
  {
    id: "tpl-welcome-reminder",
    nameAr: "تذكير بخصم الترحيب 15%",
    goal: "offer_reminder",
    title: "خصمك الترحيبي 15% لسه مستنيك ✨",
    body: "استخدم كود الترحيب الخاص بك قبل انتهاء صلاحيته واستمتع بأجود بن محمص طازج.",
    targetUrl: "/shop",
    ctaLabel: "تسوّق واستفد بالخصم",
    recommendedSegments: ["unused_or_expired_welcome_coupon", "without_orders"],
  },
  {
    id: "tpl-reactivate-inactive",
    nameAr: "استعادة العملاء غير النشطين",
    goal: "reactivate_inactive",
    title: "وحشتنا قهوتك معانا ☕",
    body: "رجعنا بتحميصات طازجة ونكهات جديدة في Doctor's Coffee. شوف الجديد في المتجر دلوقتي.",
    targetUrl: "/drinks",
    ctaLabel: "شوف القائمة الآن",
    recommendedSegments: ["inactive_recent", "active_push"],
  },
  {
    id: "tpl-new-offer",
    nameAr: "إعلان عرض جديد",
    goal: "new_offer",
    title: "عرض جديد على مشروبات وبن Doctor's Coffee",
    body: "عروضنا الجديدة متاحة الآن لفترة محدودة — اطلب قهوتك المفضلة بسهولة من المتجر.",
    targetUrl: "/shop",
    ctaLabel: "تصفح العروض",
    recommendedSegments: ["all_registered", "active_push"],
  },
];

export interface SmartSuggestionOutput {
  sourceLabel: string;
  suggestedTitle: string;
  suggestedBody: string;
  suggestedCta: string;
  suggestedCairoTimeWindow: string;
  recommendedSegments: SegmentKey[];
  contentChecks: Array<{
    ok: boolean;
    messageAr: string;
  }>;
}

/**
 * Deterministic rule-based campaign suggestions (transparently labeled as rule-based,
 * never claiming AI/LLM). Never auto-sends any campaign.
 */
export function buildRuleBasedSuggestions(params: {
  goal: CampaignGoal;
  title: string;
  body: string;
  targetUrl: string;
}): SmartSuggestionOutput {
  const byGoal: Record<
    CampaignGoal,
    { title: string; body: string; cta: string; time: string; segments: SegmentKey[] }
  > = {
    new_offer: {
      title: "عرض خاص جديد من Doctor's Coffee ☕",
      body: "اكتشف أحدث العروض المتاحة الآن في المتجر واطلب قهوتك الطازجة بضغطة واحدة.",
      cta: "شاهد العرض الآن",
      time: "10:00 ص – 12:00 ظهراً أو 6:00 م – 8:00 م (بتوقيت القاهرة)",
      segments: ["all_registered", "active_push"],
    },
    returning_customers: {
      title: "نورتنا دايماً في Doctor's Coffee ☕",
      body: "تحميصتنا الجديدة جاهزة لعشاق القهوة — اطلب توليفتك المفضلة الآن.",
      cta: "اطلب توليفتك المفضلة",
      time: "9:30 ص – 11:30 ص (بتوقيت القاهرة — وقت قهوة الصباح)",
      segments: ["returning_customers", "active_push"],
    },
    offer_reminder: {
      title: "تذكير: خصم الترحيب 15% ما زال متاحاً ✨",
      body: "استخدم كوبون الترحيب في سلة المشتريات قبل انتهاء المدة واستمتع بقهوتك الطازجة.",
      cta: "استخدم الكوبون الآن",
      time: "1:00 م – 3:00 م (بتوقيت القاهرة)",
      segments: ["unused_or_expired_welcome_coupon", "without_orders"],
    },
    new_product: {
      title: "وصلت توليفة جديدة في المحمصة ☕",
      body: "كن من أوائل من يجربون منتجنا الجديد المحمص بعناية في Doctor's Coffee.",
      cta: "جرّب المنتج الجديد",
      time: "11:00 ص – 1:00 م (بتوقيت القاهرة)",
      segments: ["with_orders", "active_push"],
    },
    increase_visits: {
      title: "قهوتك الطازجة جاهزة في المتجر ☕",
      body: "تصفح تشكيلة البن العربي والتركي والمشروبات الباردة والساخنة الآن.",
      cta: "تصفح المتجر",
      time: "5:00 م – 7:30 م (بتوقيت القاهرة)",
      segments: ["all_registered", "active_push"],
    },
    reactivate_inactive: {
      title: "مفتقدينك في Doctor's Coffee ☕",
      body: "مرّ وقت منذ آخر زيارة — ارجع تصفح تشكيلتنا الطازجة واختر قهوتك المفضلة.",
      cta: "ارجع للمتجر",
      time: "6:00 م – 8:30 م (بتوقيت القاهرة)",
      segments: ["inactive_recent", "active_push"],
    },
    seasonal: {
      title: "تحية دافئة من Doctor's Coffee ☕",
      body: "شاركنا أجواء الموسم مع فنجان قهوة محمص طازج يصلك أينما كنت.",
      cta: "اكتشف التشكيلة",
      time: "7:00 م – 9:00 م (بتوقيت القاهرة)",
      segments: ["all_registered", "active_push"],
    },
    custom: {
      title: "تحديث جديد من Doctor's Coffee ☕",
      body: "اطّلع على أحدث أخبار ومنتجات Doctor's Coffee مباشرة من المتجر.",
      cta: "افتح المتجر",
      time: "10:00 ص – 12:00 ظهراً (بتوقيت القاهرة)",
      segments: ["active_push"],
    },
  };

  const preset = byGoal[params.goal] ?? byGoal.custom;
  const titleLen = params.title.trim().length;
  const bodyLen = params.body.trim().length;

  const contentChecks: Array<{ ok: boolean; messageAr: string }> = [
    {
      ok: titleLen >= 6 && titleLen <= 55,
      messageAr:
        titleLen === 0
          ? "أضف عنواناً قصيراً وجذاباً (يفضّل أقل من 55 حرفاً ليظهر كاملاً على الهاتف)."
          : titleLen > 55
          ? `العنوان طويل نسبياً (${titleLen} حرفاً) — اختصاره لأقل من 55 حرفاً يمنع قصّه في إشعارات الهاتف.`
          : `طول العنوان مثالي (${titleLen} حرفاً) للعرض الكامل على الجوال.`,
    },
    {
      ok: bodyLen >= 15 && bodyLen <= 140,
      messageAr:
        bodyLen === 0
          ? "أضف نص رسالة واضح يشرح الفائدة للعميل بدون إطالة."
          : bodyLen > 140
          ? `نص الإشعار (${bodyLen} حرفاً) قد يُختصر على شاشة القفل — الأفضل بين 40 و140 حرفاً.`
          : `نص الإشعار مختصر وواضح (${bodyLen} حرفاً).`,
    },
    {
      ok: params.targetUrl.startsWith("/") && !params.targetUrl.startsWith("//"),
      messageAr: "الرابط المستهدف مسار داخلي آمن داخل المتجر.",
    },
  ];

  return {
    sourceLabel: "اقتراحات ذكية مبنية على قواعد تحسين الإشعارات (بدون ذكاء اصطناعي خارجي)",
    suggestedTitle: preset.title,
    suggestedBody: preset.body,
    suggestedCta: preset.cta,
    suggestedCairoTimeWindow: preset.time,
    recommendedSegments: preset.segments,
    contentChecks,
  };
}

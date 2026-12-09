import React from "react";
import Link from "next/link";

export type ExploringPreset =
  | "about"
  | "shop"
  | "wholesale"
  | "delivery"
  | "track"
  | "contact";

interface ExploringCard {
  title: string;
  subtitle: string;
  href: string;
  badge: string;
  icon: string;
  ctaText: string;
}

const PRESET_CARDS: Record<ExploringPreset, ExploringCard[]> = {
  about: [
    {
      title: "قائمة وحبوب القهوة",
      subtitle: "تصفح 10 أصناف معتمدة من البن أحادي المصدر وتوليفات الإسبريسو الفاخرة.",
      href: "/shop",
      badge: "المتجر",
      icon: "☕",
      ctaText: "تصفح الكتالوج ⭢",
    },
    {
      title: "توريد الكافيهات بالجملة",
      subtitle: "حلول توريد مرنة للكافيهات والمطاعم مع ثبات بروفايل التحميص وتجربة العينات.",
      href: "/wholesale",
      badge: "حلول B2B",
      icon: "📦",
      ctaText: "خدمات الجملة ⭢",
    },
    {
      title: "زيارة الفرع والتواصل",
      subtitle: "نرحب بكم يومياً في فرعنا بمول تروفال في مدينة السادات لتجربة القهوة طازجة.",
      href: "/contact",
      badge: "تواصل معنا",
      icon: "📍",
      ctaText: "بيانات التواصل ⭢",
    },
  ],
  shop: [
    {
      title: "معلومات وسياسة التوصيل",
      subtitle: "توصيل محلي سريع داخل مدينة السادات مع الدفع نقداً عند الاستلام وتأكيد هاتفي.",
      href: "/delivery",
      badge: "التوصيل",
      icon: "🛵",
      ctaText: "تفاصيل التوصيل ⭢",
    },
    {
      title: "قائمة المشروبات الطازجة",
      subtitle: "تصفح مشروباتنا الساخنة والمثلجة المحضرة طازجة مع خيارات الحجم والإضافات.",
      href: "/drinks",
      badge: "المشروبات",
      icon: "🥤",
      ctaText: "تصفح المشروبات ⭢",
    },
    {
      title: "توريد الكافيهات والمطاعم",
      subtitle: "حلول كميات الجملة وتوليفات التوقيع الخاصة لكافيهك في مدينة السادات.",
      href: "/wholesale",
      badge: "الجملة",
      icon: "💼",
      ctaText: "خدمات الجملة ⭢",
    },
  ],
  wholesale: [
    {
      title: "تواصل مباشر مع مسؤول التوريد",
      subtitle: "تحدث فورياً عبر واتساب أو الهاتف لتنسيق جلسة تذوق وتجربة عينات البن.",
      href: "/contact",
      badge: "اتصال مباشر",
      icon: "📱",
      ctaText: "تواصل معنا ⭢",
    },
    {
      title: "استكشف محاصيل وخلطات البن",
      subtitle: "اطلع على تفاصيل حبوب البرازيل، كولومبيا، إثيوبيا، وتوليفات الإسبريسو المتوفرة.",
      href: "/shop",
      badge: "قائمة البن",
      icon: "☕",
      ctaText: "عرض الأصناف ⭢",
    },
    {
      title: "قصة المحمصة وفلسفة الجودة",
      subtitle: "تعرف على معايير الفرز والتذوق (Cupping) وضبط بروفايلات التحميص في السادات.",
      href: "/about",
      badge: "من نحن",
      icon: "✨",
      ctaText: "اقرأ حكايتنا ⭢",
    },
  ],
  delivery: [
    {
      title: "تصفح قائمة القهوة واطلب",
      subtitle: "اختر نوع بنك المفضل والوزن المناسب (250g، 500g، 1kg) مع درجة الطحن المختارة.",
      href: "/shop",
      badge: "المتجر",
      icon: "☕",
      ctaText: "تصفح القهوة ⭢",
    },
    {
      title: "قائمة المشروبات المميزة",
      subtitle: "اختر مشروبك المفضل ساخناً أو مثلجاً مع إمكانية إضافة الإضافات التي تحبها.",
      href: "/drinks",
      badge: "المشروبات",
      icon: "🥤",
      ctaText: "استكشف المشروبات ⭢",
    },
    {
      title: "تواصل للاستفسار أو الدعم",
      subtitle: "فريق فرع تروفال مول متاح هاتفياً وعبر واتساب للرد على أي استفسار حول التوصيل.",
      href: "/contact",
      badge: "الدعم المباشر",
      icon: "💬",
      ctaText: "قنوات التواصل ⭢",
    },
  ],
  track: [
    {
      title: "طلب تشكيلة بن جديدة",
      subtitle: "استكشف المزيد من سلالات الأرابيكا النقية وتوليفات التحميص الداكن والمتوسط.",
      href: "/shop",
      badge: "المتجر",
      icon: "☕",
      ctaText: "تسوق الآن ⭢",
    },
    {
      title: "شروط وسياسة التوصيل",
      subtitle: "تعرف على كيفية احتساب رسوم التوصيل وتأكيد العنوان داخل مدينة السادات.",
      href: "/delivery",
      badge: "التوصيل",
      icon: "🛵",
      ctaText: "دليل التوصيل ⭢",
    },
    {
      title: "خدمة العملاء وتعديل الطلب",
      subtitle: "تواصل هاتفياً مع المتجر في حال رغبتك بتعديل العنوان أو تأكيد موعد الاستلام.",
      href: "/contact",
      badge: "خدمة العملاء",
      icon: "📞",
      ctaText: "تواصل مع المتجر ⭢",
    },
  ],
  contact: [
    {
      title: "تسوق قهوتك المفضلة",
      subtitle: "اطلب أكياس البن الطازجة واستلمها عند باب منزلك في مدينة السادات.",
      href: "/shop",
      badge: "المتجر",
      icon: "☕",
      ctaText: "قائمة القهوة ⭢",
    },
    {
      title: "حكاية ومحمصة DR's Coffee",
      subtitle: "تعرف على رحلة شغف القهوة في تروفال مول وسر تميز كل فنجان نقدمه.",
      href: "/about",
      badge: "من نحن",
      icon: "📖",
      ctaText: "اكتشف حكايتنا ⭢",
    },
    {
      title: "توريد البن بالجملة للكافيهات",
      subtitle: "حلول خاصة لأصحاب المشروعات والمطاعم مع استشارات ضبط جودة الاستخلاص.",
      href: "/wholesale",
      badge: "الجملة",
      icon: "📦",
      ctaText: "خدمات التوريد ⭢",
    },
  ],
};

interface ContinueExploringProps {
  preset: ExploringPreset;
  title?: string;
  subtitle?: string;
  className?: string;
}

export function ContinueExploring({
  preset,
  title = "واصل استكشاف DR's Coffee",
  subtitle = "تنقل بسلاسة بين خدماتنا وقائمتنا لتكتمل تجربة قهوتك المثالية.",
  className = "",
}: ContinueExploringProps) {
  const cards = PRESET_CARDS[preset] || PRESET_CARDS.shop;

  return (
    <section
      aria-label="متابعة التصفح"
      className={`py-12 md:py-16 border-t border-border-default/80 bg-surface-raised/40 ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
          <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1.5">
            وجهات مقترحة
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-palette-dark-espresso tracking-tight mb-2">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
          {cards.map((card, idx) => (
            <Link
              key={idx}
              href={card.href}
              prefetch={false}
              className="group p-5 sm:p-6 rounded-2xl bg-surface-base border border-border-default hover:border-palette-coffee-brown/60 hover:shadow-warm-sm transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="w-10 h-10 rounded-xl bg-palette-warm-beige/60 text-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    {card.icon}
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface-raised border border-border-subtle text-palette-latte">
                    {card.badge}
                  </span>
                </div>

                <h3 className="text-base font-bold text-palette-dark-espresso mb-1.5 group-hover:text-palette-coffee-brown transition-colors">
                  {card.title}
                </h3>
                <p className="text-xs text-palette-roasted-brown leading-relaxed mb-4">
                  {card.subtitle}
                </p>
              </div>

              <div className="pt-3 border-t border-border-subtle/80 flex items-center justify-between text-xs font-bold text-palette-coffee-brown group-hover:text-palette-dark-espresso transition-colors">
                <span>{card.ctaText}</span>
                <span className="text-sm transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true">
                  ←
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

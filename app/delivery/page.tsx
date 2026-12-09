import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BRAND_INFO } from "@/lib/constants/navigation";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export const metadata: Metadata = {
  title: "خدمة وسياسة التوصيل داخل مدينة السادات",
  description:
    "تعرف على خدمة وسياسة توصيل البن الطازج والمشروبات في مدينة السادات من Doctor's Coffee (دكتورز كوفي). الدفع عند الاستلام وتأكيد الطلب عبر واتساب.",
  alternates: {
    canonical: "/delivery",
  },
  openGraph: {
    title: "التوصيل المنزلي داخل مدينة السادات | Doctor's Coffee",
    description: "قهوتك المفضلة طازجة لحد باب بيتك في مدينة السادات من تروفال مول.",
    url: "/delivery",
    locale: "ar_EG",
    type: "website",
  },
};

export default function DeliveryPage() {
  const deliverySteps = [
    {
      num: "١",
      title: "اختيار البن ودرجة الطحن",
      desc: "تصفح الكتالوج واختر نوع البن المفضل والوزن (250g، 500g، 1kg)، وحدد ما إذا كنت ترغب في حبوب كاملة أو طحن مخصص (إسبريسو، فلتر، تركي).",
    },
    {
      num: "٢",
      title: "تأكيد الطلب والتوصيل هاتفياً",
      desc: "يتواصل معك فريق فرع تروفال مول هاتفياً لتأكيد تفاصيل العنوان بدقة وتحديد مصاريف التوصيل المناسبة لموقعك داخل مدينة السادات.",
    },
    {
      num: "٣",
      title: "الطحن والتعبئة الطازجة",
      desc: "يتم تجهيز وطحن قهوتك فور تأكيد الطلب، وتعبئتها في أكياس محكمة الغلق مزودة بصمام تنفيس أحادي الاتجاه لحفظ كامل الزيوت العطرية.",
    },
    {
      num: "٤",
      title: "الاستلام والدفع نقداً عند الباب",
      desc: "يصلك مندوب التوصيل حتى باب منزلك في مدينة السادات؛ تقوم بمعاينة الطلب وسداد القيمة نقداً عند الاستلام (Cash on Delivery).",
    },
  ];

  const deliveryFaqs = [
    {
      q: "كيف يتم تحديد مصاريف التوصيل؟",
      a: "تُحدد مصاريف التوصيل بدقة وبشكل يدوي من قبل إدارة الفرع أثناء المكالمة الهاتفية لتأكيد الطلب، وفقاً للمنطقة المحددة داخل مدينة السادات، ولا يتم تحصيل أي مبالغ مسبقة.",
    },
    {
      q: "ما هي طرق الدفع المتاحة؟",
      a: "الدفع متاح حصرياً نقداً عند الاستلام (Cash on Delivery - COD) عند وصول المندوب واستلامك لأكياس القهوة.",
    },
    {
      q: "كيف أتابع حالة طلبي بعد إتمامه؟",
      a: "بمجرد تأكيد طلبك عبر واتساب مع فريق فرع تروفال مول، نتابع معك مباشرة موعد التحضير وخروج المندوب حتى استلام الطلب.",
    },
    {
      q: "ماذا لو رغبت في تعديل العنوان أو إلغاء الطلب؟",
      a: "يمكنك التعديل أو طلب الإلغاء هاتفياً أو عبر واتساب بالتواصل المباشر مع فرعنا في تروفال مول قبل خروج الطلب مع المندوب.",
    },
  ];

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* 1. Header & Breadcrumbs */}
      <div className="bg-surface-raised border-b border-border-default/80 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <nav aria-label="مسار التنقل" className="mb-4 text-xs sm:text-sm text-palette-latte">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="hover:text-palette-dark-espresso transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-palette-dark-espresso" aria-current="page">
                خدمة التوصيل
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
              <span>التوصيل المحلي السريع</span>
              <span className="opacity-40" aria-hidden="true">|</span>
              <span className="font-editorial text-xs">Sadat City Delivery</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-palette-dark-espresso tracking-tight mb-4">
              قهوتك المفضلة طازجة لحد باب بيتك في السادات
            </h1>
            <p className="text-base sm:text-lg text-palette-roasted-brown leading-relaxed">
              خدمة توصيل مخصصة لأهالي مدينة السادات تضمن وصول البن بطزاجة المحمصة وتغليف محكم، مع مرونة الدفع نقداً عند الاستلام.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Key Delivery Highlights Grid */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs">
              <span className="w-12 h-12 rounded-xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center text-xl mb-4">
                📞
              </span>
              <h2 className="text-lg font-bold text-palette-dark-espresso mb-2">
                تأكيد هاتفي مباشر
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                يراجع الفرع طلبك ويتصل بك هاتفياً لتأكيد العنوان بدقة وتحديد مصاريف التوصيل بشفافية قبل بدء التجهيز.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs">
              <span className="w-12 h-12 rounded-xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center text-xl mb-4">
                💵
              </span>
              <h2 className="text-lg font-bold text-palette-dark-espresso mb-2">
                الدفع نقداً عند الاستلام (COD)
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                لا حاجة لبطاقات ائتمان مسبقة؛ يتم تحصيل قيمة القهوة ومصاريف التوصيل المؤكدة نقداً عند استلام طلبك.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs">
              <span className="w-12 h-12 rounded-xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center text-xl mb-4">
                🛡️
              </span>
              <h2 className="text-lg font-bold text-palette-dark-espresso mb-2">
                تغليف صمام الأمان (One-Way Valve)
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                أكياس ثلاثية الطبقات عازلة للرطوبة والضوء تسمح بخروج غازات التحميص الطبيعية وتمنع دخول الهواء لأقصى طزاجة.
              </p>
            </div>
          </div>

          {/* 3. Four-Step Delivery Process */}
          <div className="mb-16">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1">
                مراحل التوصيل
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-palette-dark-espresso">
                كيف يصلك طلبك من DR&apos;s Coffee؟
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {deliverySteps.map((st, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs flex flex-col justify-between"
                >
                  <div>
                    <span className="w-9 h-9 rounded-full bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm flex items-center justify-center mb-4">
                      {st.num}
                    </span>
                    <h3 className="text-base font-bold text-palette-dark-espresso mb-2">
                      {st.title}
                    </h3>
                    <p className="text-xs text-palette-roasted-brown leading-relaxed">
                      {st.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Action Banner to Shop & Track */}
          <div className="p-8 sm:p-10 rounded-3xl bg-surface-raised border border-border-default shadow-warm-sm flex flex-col md:flex-row items-center justify-between gap-6 mb-16">
            <div className="space-y-2 text-center md:text-right">
              <h3 className="text-xl sm:text-2xl font-black text-palette-dark-espresso">
                جاهز لتجربة قهوتك الطازجة؟
              </h3>
              <p className="text-xs sm:text-sm text-palette-roasted-brown max-w-lg leading-relaxed">
                اطلب الآن من متجرنا لتصلك أكياس البن المفضلة لديك داخل مدينة السادات، أو تواصل معنا هاتفياً ({BRAND_INFO.phoneFormatted}).
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
              <Link
                href="/shop"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-xs sm:text-sm hover:bg-palette-dark-espresso transition-colors text-center shadow-warm-xs"
              >
                تصفح الكتالوج واطلب الآن ☕
              </Link>
              <Link
                href="/drinks"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-surface-base border border-border-default hover:bg-white text-xs sm:text-sm font-bold text-palette-dark-espresso transition-colors text-center"
              >
                تصفح قائمة المشروبات
              </Link>
            </div>
          </div>

          {/* 5. FAQs Section */}
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1">
                الأسئلة الشائعة
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-palette-dark-espresso">
                كل ما تحتاج معرفته عن التوصيل
              </h2>
            </div>

            <div className="space-y-4">
              {deliveryFaqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-5 sm:p-6 rounded-2xl bg-surface-raised border border-border-subtle"
                >
                  <h3 className="text-sm sm:text-base font-bold text-palette-dark-espresso mb-2 flex items-center gap-2">
                    <span className="text-palette-coffee-brown">●</span>
                    <span>{faq.q}</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed pr-4">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Contextual Navigation */}
      <ContinueExploring
        preset="delivery"
        title="استمر في استكشاف الموقع"
        subtitle="تصفح قائمة حبوب البن المتاحة، أو قائمة المشروبات، أو تواصل مع خدمة العملاء."
      />
    </div>
  );
}

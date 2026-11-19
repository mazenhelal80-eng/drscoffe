"use client";

// ==============================================================================
// DR's Coffee — B2B Wholesale & Cafe Supply Page
// File: app/wholesale/page.tsx
// Functional inquiry form & direct WhatsApp communication for business buyers.
// ==============================================================================

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BRAND_INFO } from "@/lib/constants/navigation";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export default function WholesalePage() {
  const [formData, setFormData] = useState({
    name: "",
    businessName: "",
    phone: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: null, message: "" });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          businessName: formData.businessName,
          phone: formData.phone,
          message: formData.message,
          messageType: "wholesale",
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "تعذر إرسال طلب التوريد حالياً.");
      }

      setStatus({
        type: "success",
        message: result.message || "تم استلام طلب التوريد بنجاح! سيتواصل معك مسؤول الجملة هاتفياً.",
      });
      // Keep formData so they can optionally send to WhatsApp as well
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء إرسال الطلب.";
      setStatus({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `مرحباً DR's Coffee، أود الاستفسار عن توريد البن بالجملة للكافيه:\n` +
      `الاسم: ${formData.name || "---"}\n` +
      `اسم الكافيه / النشاط: ${formData.businessName || "---"}\n` +
      `رقم الهاتف: ${formData.phone || "---"}\n` +
      `الاستفسار: ${formData.message || "طلب عينات وتفاصيل التوريد"}`
  );

  const wholesalePillars = [
    {
      num: "01",
      title: "ثبات بروفايل التحميص",
      desc: "نلتزم بمنحنيات تحميص حرارية دقيقة ومراقبة، لكي يظل طعم كوب الإسبريسو أو التركي ثابتاً وموثوقاً في كل طلبية تستلمها.",
    },
    {
      num: "02",
      title: "توليفات خاصة وتجربة عينات",
      desc: "نساعدك على اختيار أو تصميم خلطة حصرية (Signature Blend) تلائم ذائقة رواد كافيهك وتتوافق مع مكائن الإسبريسو لديك.",
    },
    {
      num: "03",
      title: "مرونة التوريد داخل السادات",
      desc: "موقعنا في تروفال مول يمنحنا سرعة التوريد المباشر، مما يجنبك مخاطر تكدس المخزون أو تأخر الشحنات الخارجية.",
    },
  ];

  const steps = [
    {
      step: "١",
      title: "تحديد الاحتياجات والكميات",
      desc: "أرسل بيانات نشاطك ونوعية الحبوب المطلوبة (إسبريسو، بن تركي، حبوب مفردة) عبر النموذج أو واتساب.",
    },
    {
      step: "٢",
      title: "جلسة تذوق وتجربة عينات",
      desc: "نوفر لك عينات لتجربتها على مكائن الإسبريسو الخاصة بمشروعك ومعايرة الاستخلاص مع الباريستا لديك.",
    },
    {
      step: "٣",
      title: "جدولة التوريد الدوري",
      desc: "نبدأ التوريد المباشر بأكياس محكمة الغلق وفق جدول زمني يناسب استهلاك كافيهك دون انقطاع.",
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
                الجملة وتوريد الكافيهات
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
              <span>توريد الكافيهات والمطاعم</span>
              <span className="opacity-40" aria-hidden="true">|</span>
              <span className="font-editorial text-xs">B2B Wholesale</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-palette-dark-espresso tracking-tight mb-4">
              ثبات الجودة وسرعة التوريد هما أساس نجاح الباريستا
            </h1>
            <p className="text-base sm:text-lg text-palette-roasted-brown leading-relaxed">
              شريكك الموثوق لتوريد حبوب البن المحمصة طازجاً في مدينة السادات، بحلول مرونة تلائم حجم نشاط كافيهك ومواصفات مكائنك.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Visual Intro & Value Proposition */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-16">
            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-palette-roasted-brown leading-relaxed">
              <h2 className="text-2xl sm:text-3xl font-black text-palette-dark-espresso mb-3">
                لماذا يعتمد أصحاب الكافيهات على DR&apos;s Coffee؟
              </h2>
              <p>
                ندرك أن كوب القهوة المتسق هو رأس مال أي كافيه؛ لذلك نولي اهتماماً خاصاً بدرجة ثبات التحميص، ونوفر أصناف أرابيكا نقية وتوليفات إسبريسو تمنح كريما ذهبية غنية ومذاقاً متزناً لا يتغير من أسبوع لآخر.
              </p>
              <p>
                موقعنا المحلي داخل تروفال مول بمدينة السادات يتيح لأصحاب المشروعات في المدينة سهولة التواصل والتوريد السريع، مما يضمن طزاجة البن ويمنع تكدس الأكياس أو تأثرها بعوامل التخزين الطويل.
              </p>

              <div className="pt-2">
                <a
                  href={`${BRAND_INFO.whatsappUrl}?text=${encodeURIComponent("مرحباً DR's Coffee، أود التنسيق بخصوص توريد بن بالجملة لكافيه في السادات.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs sm:text-sm shadow-warm-xs transition-colors"
                >
                  <span>💬</span>
                  <span>محادثة مسؤول التوريد عبر واتساب ({BRAND_INFO.phoneFormatted})</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden bg-surface-raised border border-border-default shadow-warm-md">
                <div className="relative aspect-[4/3] bg-palette-warm-beige/30">
                  <Image
                    src="/images/wholesale-b2b.jpg"
                    alt="أكياس حبوب القهوة بالجملة لتوريد الكافيهات من DR's Coffee"
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Three Wholesale Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {wholesalePillars.map((item, idx) => (
              <div
                key={idx}
                className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-xs flex flex-col justify-between"
              >
                <div>
                  <span className="font-editorial text-3xl font-bold text-palette-latte block mb-3" dir="ltr">
                    {item.num}
                  </span>
                  <h3 className="text-lg font-bold text-palette-dark-espresso mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-palette-roasted-brown leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* 4. How Wholesale Works */}
          <div className="mb-16 p-8 sm:p-10 rounded-3xl bg-surface-raised border border-border-default shadow-warm-sm">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1">
                آلية التعامل
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-palette-dark-espresso">
                خطوات بدء التوريد لكافيهك
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {steps.map((st, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-surface-base border border-border-subtle flex flex-col justify-between"
                >
                  <div>
                    <span className="w-8 h-8 rounded-full bg-palette-coffee-brown text-palette-soft-cream font-bold text-xs flex items-center justify-center mb-3">
                      {st.step}
                    </span>
                    <h3 className="text-sm font-bold text-palette-dark-espresso mb-1.5">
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

          {/* 5. Functional Inquiry Form & Direct Contact */}
          <div className="max-w-2xl mx-auto bg-surface-raised rounded-3xl border border-border-default p-6 sm:p-10 shadow-warm-sm">
            <div className="text-center mb-8">
              <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1">
                استمارة طلب التوريد
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-palette-dark-espresso mb-2">
                سجل بيانات كافيهك لنبدأ التنسيق
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown">
                املأ النموذج التالي وسيتم حفظ استفسارك في نظامنا والتواصل معك هاتفياً أو عبر واتساب.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="w-name" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  اسم المسؤول (أو صاحب الكافيه) *
                </label>
                <input
                  id="w-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: أحمد محمد"
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                />
              </div>

              <div>
                <label htmlFor="w-business" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  اسم الكافيه أو النشاط التجاري *
                </label>
                <input
                  id="w-business"
                  type="text"
                  required
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  placeholder="مثال: كافيه رشفة — مدينة السادات"
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                />
              </div>

              <div>
                <label htmlFor="w-phone" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  رقم الهاتف أو الواتساب للتواصل *
                </label>
                <input
                  id="w-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="010XXXXXXXX"
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown font-mono"
                />
              </div>

              <div>
                <label htmlFor="w-msg" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  نوعية الحبوب أو حجم الاستهلاك المتوقع *
                </label>
                <textarea
                  id="w-msg"
                  rows={4}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="مثال: نحتاج حبوب إسبريسو بكريما جيدة بمعدل أسبوعي، ونرغب في تجربة عينات..."
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                />
              </div>

              {status.type === "error" && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <span>⚠</span>
                  <span>{status.message}</span>
                </div>
              )}

              {status.type === "success" && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>✓</span>
                    <span>{status.message}</span>
                  </div>
                  <p className="text-emerald-700">
                    يمكنك أيضاً تسريع المتابعة بإرسال نفس البيانات فوراً عبر واتساب بنقرة واحدة:
                  </p>
                  <a
                    href={`https://wa.me/201038314642?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#25D366] text-white font-bold text-xs hover:bg-[#20ba59] transition-colors"
                  >
                    <span>💬</span>
                    <span>إرسال هذه البيانات عبر واتساب الآن</span>
                  </a>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:flex-1 py-3 px-6 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm hover:bg-palette-dark-espresso shadow-warm-xs transition-colors disabled:opacity-50"
                >
                  {loading ? "جاري الإرسال..." : "إرسال طلب التوريد ⭢"}
                </button>

                <a
                  href={`https://wa.me/201038314642?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-base border border-border-default hover:border-emerald-600/40 text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>💬</span>
                  <span>تواصل فوري واتساب</span>
                </a>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 6. Contextual Navigation */}
      <ContinueExploring
        preset="wholesale"
        title="استكشف المزيد من خدماتنا"
        subtitle="تصفح قائمة حبوب البن المتاحة، أو تواصل معنا للاستفسارات العامة وزيارة الفرع."
      />
    </div>
  );
}

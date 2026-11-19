"use client";

// ==============================================================================
// DR's Coffee — Official Contact Us Page
// File: app/contact/page.tsx
// Verified phone, WhatsApp, location in Traval Mall, and functional contact form.
// ==============================================================================

import React, { useState } from "react";
import Link from "next/link";
import { BRAND_INFO } from "@/lib/constants/navigation";
import { ContinueExploring } from "@/components/shared/ContinueExploring";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    messageType: "inquiry",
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
          phone: formData.phone,
          messageType: formData.messageType,
          message: formData.message,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "تعذر إرسال رسالتك حالياً.");
      }

      setStatus({
        type: "success",
        message: result.message || "تم استلام رسالتك بنجاح! سيتواصل معك فريق DR's Coffee قريباً.",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء إرسال الرسالة.";
      setStatus({ type: "error", message: msg });
    } finally {
      setLoading(false);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `مرحباً DR's Coffee،\n` +
      `الاسم: ${formData.name || "---"}\n` +
      `الهاتف: ${formData.phone || "---"}\n` +
      `الرسالة: ${formData.message || "استفسار بخصوص منتجات أو خدمات القهوة"}`
  );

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
                تواصل معنا
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
              <span>خدمة العملاء والفرع</span>
              <span className="opacity-40" aria-hidden="true">|</span>
              <span className="font-editorial text-xs">Customer Service</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-palette-dark-espresso tracking-tight mb-4">
              يسعدنا دائماً تواصلكم وزيارتكم
            </h1>
            <p className="text-base sm:text-lg text-palette-roasted-brown leading-relaxed">
              فريق DR&apos;s Coffee في خدمتكم يومياً للرد على كافة استفسارات القهوة، ومتابعة الطلبات، وتنسيق التوريد في مدينة السادات.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Direct Verified Channels Grid */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            
            {/* Card 1: Official WhatsApp */}
            <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-default hover:border-[#25D366]/60 shadow-warm-xs transition-all flex flex-col justify-between">
              <div>
                <span className="w-12 h-12 rounded-xl bg-emerald-50 text-[#25D366] flex items-center justify-center text-2xl mb-4">
                  💬
                </span>
                <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
                  القناة الأسرع
                </span>
                <h2 className="text-lg font-bold text-palette-dark-espresso mb-1">
                  محادثة واتساب الرسمية
                </h2>
                <p className="text-xs text-palette-roasted-brown leading-relaxed mb-4">
                  اطلب قهوتك، استفسر عن الأسعار، أو نسق موعد التوصيل الفوري مع الفرع مباشرة.
                </p>
              </div>

              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold text-center transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <span>محادثة فورية ({BRAND_INFO.phoneFormatted})</span>
                <span aria-hidden="true">←</span>
              </a>
            </div>

            {/* Card 2: Phone Call */}
            <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-coffee-brown/60 shadow-warm-xs transition-all flex flex-col justify-between">
              <div>
                <span className="w-12 h-12 rounded-xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center text-xl mb-4">
                  📞
                </span>
                <span className="text-[11px] font-bold text-palette-latte uppercase tracking-wider block mb-1">
                  الاتصال الهاتفي
                </span>
                <h2 className="text-lg font-bold text-palette-dark-espresso mb-1">
                  خدمة العملاء والفرع
                </h2>
                <p className="text-xs text-palette-roasted-brown leading-relaxed mb-4">
                  متاحون للاتصال المباشر يومياً لمتابعة الطلبات وتعديل العناوين والاستفسارات العامة.
                </p>
              </div>

              <a
                href={`tel:${BRAND_INFO.phone}`}
                className="w-full py-3 px-4 rounded-xl bg-palette-coffee-brown hover:bg-palette-dark-espresso text-palette-soft-cream text-xs font-bold text-center transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <span>اتصال هاتفياً ({BRAND_INFO.phoneFormatted})</span>
                <span aria-hidden="true">📞</span>
              </a>
            </div>

            {/* Card 3: Branch Location in Traval Mall */}
            <div className="p-6 sm:p-8 rounded-2xl bg-surface-raised border border-border-default hover:border-palette-coffee-brown/60 shadow-warm-xs transition-all flex flex-col justify-between sm:col-span-2 lg:col-span-1">
              <div>
                <span className="w-12 h-12 rounded-xl bg-palette-warm-beige/70 text-palette-coffee-brown flex items-center justify-center text-xl mb-4">
                  📍
                </span>
                <span className="text-[11px] font-bold text-palette-latte uppercase tracking-wider block mb-1">
                  الفرع والضيافة
                </span>
                <h2 className="text-lg font-bold text-palette-dark-espresso mb-1">
                  تروفال مول — مدينة السادات
                </h2>
                <p className="text-xs text-palette-roasted-brown leading-relaxed mb-4">
                  ساعات العمل: {BRAND_INFO.operatingHours}. نرحب بكم لتذوق القهوة وشراء الحبوب طازجة.
                </p>
              </div>

              <a
                href={BRAND_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-surface-base border border-border-default hover:bg-white text-palette-dark-espresso text-xs font-bold text-center transition-colors flex items-center justify-center gap-2"
              >
                <span>فتح الموقع في Google Maps</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

          </div>

          {/* 3. Functional Contact Message Form */}
          <div className="max-w-2xl mx-auto bg-surface-raised rounded-3xl border border-border-default p-6 sm:p-10 shadow-warm-sm mb-16">
            <div className="text-center mb-8">
              <span className="text-xs font-bold text-palette-coffee-brown uppercase tracking-wider block mb-1">
                راسلنا إلكترونياً
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-palette-dark-espresso mb-2">
                أرسل استفسارك أو ملاحظتك
              </h2>
              <p className="text-xs sm:text-sm text-palette-roasted-brown">
                تصل رسالتك مباشرة إلى فريق إدارة DR&apos;s Coffee وسيتم الرد عليك في أسرع وقت.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="c-name" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  الاسم الكريم *
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: سارة أحمد"
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                />
              </div>

              <div>
                <label htmlFor="c-phone" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  رقم الهاتف للتواصل *
                </label>
                <input
                  id="c-phone"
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
                <label htmlFor="c-type" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  نوع الرسالة *
                </label>
                <select
                  id="c-type"
                  value={formData.messageType}
                  onChange={(e) => setFormData({ ...formData, messageType: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-border-default bg-surface-base text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
                >
                  <option value="inquiry">استفسار عام أو طلب بن</option>
                  <option value="wholesale">طلب توريد كافيهات (جملة)</option>
                  <option value="complaint">ملاحظة أو شكوى على طلب</option>
                </select>
              </div>

              <div>
                <label htmlFor="c-msg" className="block text-xs font-bold text-palette-dark-espresso mb-1">
                  نص الرسالة أو الاستفسار *
                </label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="اكتب استفسارك بالتفصيل وسنسعد بمساعدتك..."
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
                    يمكنك أيضاً المتابعة المباشرة وفوراً عبر واتساب بنقرة واحدة:
                  </p>
                  <a
                    href={`https://wa.me/201038314642?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#25D366] text-white font-bold text-xs hover:bg-[#20ba59] transition-colors"
                  >
                    <span>💬</span>
                    <span>إرسال عبر واتساب الآن</span>
                  </a>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:flex-1 py-3 px-6 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-bold text-sm hover:bg-palette-dark-espresso shadow-warm-xs transition-colors disabled:opacity-50"
                >
                  {loading ? "جاري الإرسال..." : "إرسال الرسالة ⭢"}
                </button>

                <a
                  href={`https://wa.me/201038314642?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-surface-base border border-border-default hover:border-emerald-600/40 text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>💬</span>
                  <span>تواصل عبر واتساب</span>
                </a>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 4. Contextual Navigation */}
      <ContinueExploring
        preset="contact"
        title="استمر في تصفح الموقع"
        subtitle="اكتشف تشكيلة حبوب البن المحمصة طازجاً، أو اقرأ حكاية DR's Coffee في السادات."
      />
    </div>
  );
}

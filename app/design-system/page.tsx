import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/constants/seo";

export const metadata: Metadata = {
  title: "Design System",
  robots: NOINDEX_ROBOTS,
};

export default function DesignSystemPage() {
  const primaryPaletteList = [
    { name: "Warm Beige", arName: "بيج دافئ", hex: "#F5E8DA", role: "خلفيات الأقسام والأسطح المتبادلة" },
    { name: "Coffee Brown", arName: "بني القهوة", hex: "#765333", role: "اللون الرئيسي للعلامة وأزرار الإجراءات (CTAs)" },
    { name: "Dark Espresso", arName: "إسبريسو داكن", hex: "#2D1D13", role: "النصوص الأساسية والعناوين والفوتر" },
    { name: "Soft Cream", arName: "كريمي ناعم", hex: "#FAF6F0", role: "الخلفية العامة للصفحة وأسطح البطاقات" },
  ];

  const supportingPaletteList = [
    { name: "Muted Gold (Latte)", arName: "لاتيه / ذهبي هادئ", hex: "#B99A79", role: "حالات التمرير واللمسات الجمالية الثانوية" },
    { name: "Light Beige (Sand)", arName: "رملي / بيج فاتح", hex: "#D8C1A7", role: "الحدود والفواصل وحالات التعطيل" },
    { name: "Secondary Brown (Roasted)", arName: "بني محمص", hex: "#594536", role: "النصوص الثانوية وحالات الضغط للعلامة" },
  ];

  const semanticStatusList = [
    { name: "نجاح (Success)", hex: "#4A7C59", bg: "#EAF3EC", desc: "تأكيد الطلبات وإشعارات الإتمام" },
    { name: "خطأ (Error)", hex: "#8B2E2E", bg: "#F5EAEA", desc: "أخطاء الإدخال والتنبيهات الحتمية" },
    { name: "تحذير (Warning)", hex: "#8B6914", bg: "#F5F0E0", desc: "تنبيهات المخزون والتوصيل" },
    { name: "معلومات (Info)", hex: "#4A6480", bg: "#EAF0F5", desc: "إرشادات الشحن والسياسات" },
  ];

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary px-4 py-12 md:px-8 lg:px-12 font-arabic selection:bg-palette-warm-beige selection:text-palette-dark-espresso">
      <div className="max-w-6xl mx-auto space-y-16">
        
        {/* Header Block */}
        <header className="border-b border-border-default pb-8 text-center space-y-4">
          <div className="inline-block px-4 py-1 rounded-full bg-bg-secondary text-brand-primary text-xs font-medium border border-border-default tracking-wide font-editorial">
            DR&apos;S COFFEE DESIGN SYSTEM — v1.0.0
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-text-primary">
            نظام التصميم والهوية المعتمدة
          </h1>
          <p className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed">
            الأساس البصري والتقني المعتمد لمشروع <span className="font-semibold text-brand-primary">DR&apos;s Coffee</span> — واجهة عربية أولاً، خطوط تحريرية راقية، ودرجات قهوة دافئة.
          </p>
          <div className="flex items-center justify-center gap-6 pt-2 text-sm text-text-muted font-editorial">
            <span>RTL: Active</span>
            <span>•</span>
            <span>Arabic-First: Active</span>
            <span>•</span>
            <span>Tailwind CSS v4</span>
          </div>
        </header>

        {/* Section 1: Color Palette */}
        <section className="space-y-8">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-bold text-text-primary flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-brand-primary inline-block"></span>
              ١. لوحة الألوان الرسمية المعتمدة
            </h2>
            <p className="text-text-secondary text-sm">
              لوحة الألوان المستخرجة 1:1 من مواثيق الهوية المعتمدة (Brand System Tokens).
            </p>
          </div>

          {/* Primary Palette */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-text-secondary">الألوان الأساسية (Primary Palette)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {primaryPaletteList.map((color) => (
                <div
                  key={color.hex}
                  className="rounded-lg p-4 border border-border-subtle bg-surface-raised shadow-warm-xs flex flex-col justify-between h-44 transition-transform hover:-translate-y-1"
                >
                  <div
                    className="w-full h-16 rounded-md border border-black/5"
                    style={{ backgroundColor: color.hex }}
                  />
                  <div className="pt-3">
                    <div className="flex justify-between items-baseline">
                      <span className="font-bold text-text-primary text-sm">{color.arName}</span>
                      <span className="text-xs font-mono text-text-muted">{color.hex}</span>
                    </div>
                    <p className="text-xs text-text-secondary font-editorial mt-0.5">{color.name}</p>
                    <p className="text-[11px] text-text-muted mt-1 truncate">{color.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Supporting Palette */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-text-secondary">الألوان المساندة (Supporting Palette)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {supportingPaletteList.map((color) => (
                <div
                  key={color.hex}
                  className="rounded-lg p-4 border border-border-subtle bg-surface-raised shadow-warm-xs flex flex-col justify-between h-44 transition-transform hover:-translate-y-1"
                >
                  <div
                    className="w-full h-16 rounded-md border border-black/5"
                    style={{ backgroundColor: color.hex }}
                  />
                  <div className="pt-3">
                    <div className="flex justify-between items-baseline">
                      <span className="font-bold text-text-primary text-sm">{color.arName}</span>
                      <span className="text-xs font-mono text-text-muted">{color.hex}</span>
                    </div>
                    <p className="text-xs text-text-secondary font-editorial mt-0.5">{color.name}</p>
                    <p className="text-[11px] text-text-muted mt-1 truncate">{color.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Semantic Status Colors */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-text-secondary">ألوان الحالات الوظيفية (Semantic Feedback)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {semanticStatusList.map((status) => (
                <div
                  key={status.hex}
                  className="rounded-lg p-4 border border-border-subtle"
                  style={{ backgroundColor: status.bg }}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: status.hex }}></span>
                    <span className="font-bold text-sm" style={{ color: status.hex }}>{status.name}</span>
                  </div>
                  <p className="text-xs text-text-secondary mt-2">{status.desc}</p>
                  <span className="text-[11px] font-mono text-text-muted mt-1 block">{status.hex}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Typography System */}
        <section className="space-y-8 border-t border-border-default pt-12">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-bold text-text-primary flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-brand-primary inline-block"></span>
              ٢. منظومة الخطوط والطباعة (Typography Scale)
            </h2>
            <p className="text-text-secondary text-sm">
              العربية أولاً بواسطة <strong className="text-text-primary">IBM Plex Sans Arabic</strong>، والإنجليزية التحريرية بواسطة <strong className="text-text-primary font-editorial">Cormorant Garamond</strong>.
            </p>
          </div>

          {/* Font Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                <span className="font-bold text-base text-brand-primary">IBM Plex Sans Arabic</span>
                <span className="text-xs text-text-muted">الخط العربي الأساسي</span>
              </div>
              <div className="space-y-3 font-arabic">
                <p className="text-3xl font-bold">قهوة مختصة بتوقيع الدكتور</p>
                <p className="text-lg text-text-secondary leading-relaxed">
                  نختار محاصيل البن الأندر من مرتفعات إثيوبيا وكولومبيا، ونحمصها يومياً بمعايير متناهية الدقة.
                </p>
                <div className="flex gap-4 text-xs text-text-muted pt-2 border-t border-border-subtle">
                  <span>Light 300</span>
                  <span>Regular 400</span>
                  <span>Medium 500</span>
                  <span>SemiBold 600</span>
                  <span>Bold 700</span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                <span className="font-bold text-base text-brand-primary font-editorial">Cormorant Garamond</span>
                <span className="text-xs text-text-muted">الخط التحريري اللاتيني</span>
              </div>
              <div className="space-y-3 font-editorial" dir="ltr">
                <p className="text-3xl font-bold">Artisanal Specialty Coffee</p>
                <p className="text-lg text-text-secondary leading-relaxed italic">
                  &ldquo;Every roast tells a story of origin, elevation, and surgical roasting precision.&rdquo;
                </p>
                <div className="flex gap-4 text-xs text-text-muted pt-2 border-t border-border-subtle font-arabic">
                  <span>Regular 400</span>
                  <span>Medium 500</span>
                  <span>SemiBold 600</span>
                  <span>Bold 700</span>
                </div>
              </div>
            </div>
          </div>

          {/* Typography Scale Table */}
          <div className="p-6 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-border-default text-text-muted text-xs">
                  <th className="pb-3 font-medium">مستوى المقياس</th>
                  <th className="pb-3 font-medium">الحجم (Desktop)</th>
                  <th className="pb-3 font-medium">الحجم (Mobile)</th>
                  <th className="pb-3 font-medium">المعاينة البصرية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                <tr>
                  <td className="py-3 font-mono text-xs text-brand-dark">--text-hero-xl</td>
                  <td className="py-3 font-mono text-xs">64px / 4rem</td>
                  <td className="py-3 font-mono text-xs">40px / 2.5rem</td>
                  <td className="py-3 text-2xl md:text-3xl font-bold text-text-primary">دكتورز كوفي</td>
                </tr>
                <tr>
                  <td className="py-3 font-mono text-xs text-brand-dark">--text-h1</td>
                  <td className="py-3 font-mono text-xs">42px / 2.625rem</td>
                  <td className="py-3 font-mono text-xs">30px / 1.875rem</td>
                  <td className="py-3 text-xl md:text-2xl font-bold text-text-primary">محمصة وبن مختص</td>
                </tr>
                <tr>
                  <td className="py-3 font-mono text-xs text-brand-dark">--text-h2</td>
                  <td className="py-3 font-mono text-xs">36px / 2.25rem</td>
                  <td className="py-3 font-mono text-xs">26px / 1.625rem</td>
                  <td className="py-3 text-lg md:text-xl font-semibold text-text-primary">مختارات التحميص الأسبوعي</td>
                </tr>
                <tr>
                  <td className="py-3 font-mono text-xs text-brand-dark">--text-body</td>
                  <td className="py-3 font-mono text-xs">16px / 1rem</td>
                  <td className="py-3 font-mono text-xs">16px / 1rem</td>
                  <td className="py-3 text-base text-text-secondary">نص المحتوى التحريري والقراءة المريحة</td>
                </tr>
                <tr>
                  <td className="py-3 font-mono text-xs text-brand-dark">--text-caption</td>
                  <td className="py-3 font-mono text-xs">12px / 0.75rem</td>
                  <td className="py-3 font-mono text-xs">12px / 0.75rem</td>
                  <td className="py-3 text-xs text-text-muted">مدينة السادات — تروفال مول</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Spacing, Radius & Shadows */}
        <section className="space-y-8 border-t border-border-default pt-12">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-bold text-text-primary flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-brand-primary inline-block"></span>
              ٣. مقاييس المسافات، الحواف والظلال (Spacing, Radius & Shadows)
            </h2>
            <p className="text-text-secondary text-sm">
              تدرج ظلال دافئة بدون رماديات SaaS الباردة، مع حواف ناعمة تتناغم مع فلسفة القهوة.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Border Radius */}
            <div className="p-6 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-4">
              <h3 className="font-bold text-base text-text-primary">انحناء الحواف (Border Radius)</h3>
              <div className="space-y-3">
                <div className="p-3 bg-bg-secondary rounded-sm text-xs border border-border-default flex justify-between">
                  <span>Small (--radius-sm)</span>
                  <span className="font-mono">6px</span>
                </div>
                <div className="p-3 bg-bg-secondary rounded-md text-xs border border-border-default flex justify-between">
                  <span>Medium (--radius-md)</span>
                  <span className="font-mono">10px</span>
                </div>
                <div className="p-3 bg-bg-secondary rounded-lg text-xs border border-border-default flex justify-between">
                  <span>Large (--radius-lg)</span>
                  <span className="font-mono">14px</span>
                </div>
                <div className="p-3 bg-bg-secondary rounded-xl text-xs border border-border-default flex justify-between">
                  <span>Extra Large (--radius-xl)</span>
                  <span className="font-mono">20px</span>
                </div>
              </div>
            </div>

            {/* Warm Shadows */}
            <div className="p-6 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-4">
              <h3 className="font-bold text-base text-text-primary">الظلال الدافئة (Warm Shadows)</h3>
              <div className="space-y-3">
                <div className="p-3 bg-surface-raised rounded-lg text-xs shadow-warm-xs border border-border-subtle flex justify-between">
                  <span>--shadow-xs</span>
                  <span className="font-mono">1px 3px</span>
                </div>
                <div className="p-3 bg-surface-raised rounded-lg text-xs shadow-warm-sm border border-border-subtle flex justify-between">
                  <span>--shadow-sm</span>
                  <span className="font-mono">2px 8px</span>
                </div>
                <div className="p-3 bg-surface-raised rounded-lg text-xs shadow-warm-md border border-border-subtle flex justify-between">
                  <span>--shadow-md</span>
                  <span className="font-mono">4px 16px</span>
                </div>
                <div className="p-3 bg-surface-raised rounded-lg text-xs shadow-warm-lg border border-border-subtle flex justify-between">
                  <span>--shadow-lg</span>
                  <span className="font-mono">8px 32px</span>
                </div>
              </div>
            </div>

            {/* Containers & Breakpoints */}
            <div className="p-6 rounded-xl bg-surface-raised border border-border-subtle shadow-warm-xs space-y-4">
              <h3 className="font-bold text-base text-text-primary">نقاط التجاوب (Breakpoints)</h3>
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-bg-secondary rounded-lg border border-border-subtle flex justify-between">
                  <span>Mobile (&lt; 768px)</span>
                  <span className="font-mono">Default RTL</span>
                </div>
                <div className="p-3 bg-bg-secondary rounded-lg border border-border-subtle flex justify-between">
                  <span>Tablet (md)</span>
                  <span className="font-mono">768px</span>
                </div>
                <div className="p-3 bg-bg-secondary rounded-lg border border-border-subtle flex justify-between">
                  <span>Desktop (lg)</span>
                  <span className="font-mono">1024px</span>
                </div>
                <div className="p-3 bg-bg-secondary rounded-lg border border-border-subtle flex justify-between">
                  <span>Container Max (2xl)</span>
                  <span className="font-mono">1440px</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Interactive UI Elements & Buttons */}
        <section className="space-y-8 border-t border-border-default pt-12">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-bold text-text-primary flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-brand-primary inline-block"></span>
              ٤. الأزرار والعناصر التفاعلية (Buttons & Tokens in Action)
            </h2>
            <p className="text-text-secondary text-sm">
              معاينة حية لتطبيق رموز التصميم على الأزرار والشارات التحريرية ومحددات الأوزان.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-surface-raised border border-border-subtle shadow-warm-sm space-y-8">
            {/* Buttons Row */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                className="px-6 py-3 rounded-lg bg-btn-primary-bg text-btn-primary-text font-medium text-sm transition-colors hover:bg-btn-primary-hover active:bg-btn-primary-pressed shadow-warm-xs"
              >
                زر رئيسي (Primary CTA)
              </button>

              <button
                type="button"
                className="px-6 py-3 rounded-lg border border-btn-secondary-border text-btn-secondary-text bg-transparent font-medium text-sm transition-colors hover:bg-btn-secondary-hover-bg"
              >
                زر ثانوي (Secondary Outline)
              </button>

              <button
                type="button"
                disabled
                className="px-6 py-3 rounded-lg bg-disabled-bg text-disabled-text font-medium text-sm cursor-not-allowed opacity-75"
              >
                زر معطل (Disabled)
              </button>
            </div>

            {/* Badges Row */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-text-muted">شارات المنتجات التحريرية (Brand Badges)</h4>
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-palette-coffee-brown text-palette-soft-cream">
                  توقيع الدكتور
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-palette-warm-beige text-palette-roasted-brown border border-border-default font-editorial">
                  VIP SELECTION
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-surface text-text-secondary border border-border-default">
                  ١٠٠٪ أرابيكا
                </span>
              </div>
            </div>

            {/* Weight Selector Demo */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-text-muted">محدد الوزن التفاعلي (Weight Selector Sample)</h4>
              <div className="inline-flex rounded-lg border border-border-default p-1 bg-bg-secondary gap-1">
                <button
                  type="button"
                  className="px-4 py-1.5 rounded-md text-xs font-semibold bg-palette-coffee-brown text-palette-soft-cream shadow-warm-xs"
                >
                  250g
                </button>
                <button
                  type="button"
                  className="px-4 py-1.5 rounded-md text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                >
                  500g
                </button>
                <button
                  type="button"
                  className="px-4 py-1.5 rounded-md text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                >
                  1kg
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border-default pt-8 pb-12 text-center text-xs text-text-muted space-y-1">
          <p>© 2026 DR&apos;S COFFEE. جميع الحقوق محفوظة — محمصة وبن دكتورز كوفي، مدينة السادات.</p>
          <p className="font-editorial text-[11px]">Sub-Milestone 2: Design System — Verified & Approved</p>
        </footer>

      </div>
    </div>
  );
}

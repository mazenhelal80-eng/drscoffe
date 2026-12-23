"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/context/CartContext";
import { useCustomer } from "./CustomerProvider";
import { normalizeCouponCode } from "@/lib/validation/customer";
import { formatPrice } from "@/lib/data/products";

interface CartCouponBoxProps {
  compact?: boolean;
  onBeforeOpenRegister?: () => void;
}

export function CartCouponBox({ compact = false, onBeforeOpenRegister }: CartCouponBoxProps) {
  const { items } = useCart();
  const {
    recognized,
    coupon: welcomeCoupon,
    storedCouponCode,
    appliedCoupon,
    setAppliedCoupon,
    openRegisterModal,
  } = useCustomer();

  const [inputCode, setInputCode] = useState(appliedCoupon?.code || storedCouponCode || "");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "info" | "error";
    text: string;
  } | null>(null);

  const itemsSig = items.map((i) => `${i.key}:${i.quantity}:${i.lineTotal}`).join("|");
  const lastValidatedSigRef = useRef<string>("");

  const applyCode = useCallback(
    async (rawCode: string, silent = false) => {
      const code = normalizeCouponCode(rawCode);
      if (!code) {
        if (!silent) {
          setFeedback({ tone: "error", text: "يرجى إدخال كود الكوبون أولاً." });
        }
        return;
      }
      if (items.length === 0) return;

      if (!silent) setLoading(true);
      if (!silent) setFeedback(null);

      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            items: items.map((it) => ({
              productId: it.productId,
              variantId: it.variantId,
              variantKey: it.variantKey,
              quantity: it.quantity,
            })),
          }),
        });
        const data = await res.json();
        lastValidatedSigRef.current = `${(data?.code || code)}::${itemsSig}`;

        if (data?.valid && data?.applied) {
          const finalCode = data.code || code;
          setInputCode(finalCode);
          setAppliedCoupon({
            code: finalCode,
            couponDiscountAmount: Number(data.couponDiscountAmount || 0),
            message: data.message || "تم تطبيق الخصم بنجاح.",
          });
          setFeedback({
            tone: "success",
            text: `تم تطبيق الكوبون (${finalCode}) — وفّرت ${formatPrice(Number(data.couponDiscountAmount || 0))}`,
          });
        } else if (data?.valid && !data?.applied && data?.reason === "automatic_discount_better") {
          setAppliedCoupon(null);
          setFeedback({
            tone: "info",
            text: data.message || "العرض التلقائي الحالي أفضل من خصم الكوبون.",
          });
        } else {
          setAppliedCoupon(null);
          setFeedback({
            tone: "error",
            text: data?.message || "الكوبون غير صالح أو يحتاج رقم الموبايل في صفحة إتمام الطلب.",
          });
        }
      } catch {
        if (!silent) {
          setFeedback({ tone: "error", text: "تعذّر التحقق من الكوبون حالياً." });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [items, itemsSig, setAppliedCoupon]
  );

  // Revalidate stored/applied coupon against the server on mount/reload and whenever cart items change
  const codeToValidate = appliedCoupon?.code || storedCouponCode;
  useEffect(() => {
    if (!codeToValidate) return;
    if (items.length === 0) {
      setAppliedCoupon(null);
      return;
    }
    const validationKey = `${codeToValidate}::${itemsSig}`;
    if (lastValidatedSigRef.current !== validationKey) {
      lastValidatedSigRef.current = validationKey;
      setInputCode(codeToValidate);
      void applyCode(codeToValidate, true);
    }
  }, [codeToValidate, items.length, itemsSig, applyCode, setAppliedCoupon]);

  const handleRemove = () => {
    setAppliedCoupon(null);
    setFeedback(null);
  };

  if (items.length === 0) return null;

  const hasIssuedWelcome = recognized && welcomeCoupon?.status === "issued";

  return (
    <div
      data-testid="cart-coupon-box"
      className={`rounded-2xl border border-[#D8C1A7] bg-white ${
        compact ? "p-3.5 space-y-2.5" : "p-4 space-y-3"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#2D1D13]">كود الخصم / الكوبون</span>
        {!recognized && (
          <button
            type="button"
            onClick={() => {
              onBeforeOpenRegister?.();
              openRegisterModal("checkout");
            }}
            className="text-[11px] font-bold text-[#765333] hover:underline cursor-pointer"
          >
            سجّل واحصل على 15% خصم
          </button>
        )}
      </div>

      {/* 1-Tap Welcome Coupon Shortcut for Registered Customers */}
      {hasIssuedWelcome && !appliedCoupon && (
        <button
          type="button"
          onClick={() => void applyCode(welcomeCoupon.code)}
          disabled={loading}
          data-testid="cart-apply-welcome-coupon-btn"
          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          <span className="truncate">استخدم كوبونك الترحيبي ({welcomeCoupon.discountValue}%)</span>
          <span
            className="shrink-0 whitespace-nowrap font-mono bg-white/15 px-2 py-0.5 rounded-md text-[11px]"
            dir="ltr"
          >
            {welcomeCoupon.code}
          </span>
        </button>
      )}

      {/* Applied state */}
      {appliedCoupon ? (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
          <div className="min-w-0">
            <span className="font-bold text-emerald-800 block">
              ✓ تم تطبيق <span className="font-mono" dir="ltr">{appliedCoupon.code}</span>
            </span>
            <span className="text-[11px] text-emerald-700">
              توفير {formatPrice(appliedCoupon.couponDiscountAmount)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="text-[11px] font-bold text-red-700 hover:underline shrink-0 cursor-pointer"
          >
            إزالة
          </button>
        </div>
      ) : (
        <div className="flex gap-1.5">
          <input
            type="text"
            value={inputCode}
            onChange={(e) => {
              setInputCode(e.target.value.toUpperCase());
              if (feedback) setFeedback(null);
            }}
            placeholder="أدخل كود الكوبون (DRS-...)"
            dir="ltr"
            aria-label="كود الكوبون"
            className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#D8C1A7] bg-[#FAF6F0] text-xs font-mono text-[#2D1D13] text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#765333]"
          />
          <button
            type="button"
            onClick={() => void applyCode(inputCode)}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[#765333] hover:bg-[#2D1D13] disabled:opacity-60 text-[#FAF6F0] text-xs font-bold transition-colors shrink-0 cursor-pointer"
          >
            {loading ? "جاري..." : "تطبيق"}
          </button>
        </div>
      )}

      {feedback && !appliedCoupon && (
        <p
          className={`text-[11px] rounded-lg px-2.5 py-1.5 border leading-relaxed ${
            feedback.tone === "info"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}

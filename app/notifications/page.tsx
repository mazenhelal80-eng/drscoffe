"use client";

import React from "react";
import Link from "next/link";
import { useCustomer } from "@/components/growth/CustomerProvider";
import { PushOptInCard } from "@/components/growth/PushOptInCard";

export default function CustomerNotificationsPage() {
  const { recognized, isLoaded, customer, openRegisterModal } = useCustomer();

  return (
    <div className="min-h-screen bg-[#FAF6F0] py-10 sm:py-16 px-4">
      <div className="max-w-lg mx-auto">
        <div className="rounded-3xl bg-white border border-[#D8C1A7] p-6 sm:p-8 shadow-warm-sm space-y-6 text-right">
          <div className="space-y-1.5 border-b border-[#F5E8DA] pb-4">
            <span className="inline-flex px-3 py-1 rounded-full bg-[#F5E8DA] border border-[#D8C1A7] text-[#765333] text-xs font-bold">
              إعدادات الإشعارات
            </span>
            <h1 className="text-2xl font-extrabold text-[#2D1D13]">
              تحكم في إشعارات Doctor&apos;s Coffee
            </h1>
            <p className="text-xs sm:text-sm text-[#594536] leading-relaxed">
              إشعارات المتصفح مستقلة تماماً عن موافقتك التسويقية العامة، ويمكنك تفعيلها أو إيقافها
              لكل جهاز على حدة.
            </p>
          </div>

          {!isLoaded ? (
            <p className="text-sm text-[#594536] py-6 text-center">جاري التحقق من حالة حسابك...</p>
          ) : !recognized || !customer ? (
            <div className="space-y-4 text-center py-4">
              <p className="text-sm text-[#594536] leading-relaxed">
                لإدارة إشعاراتك وربطها بحسابك، يرجى التسجيل أولاً في أقل من دقيقة (الاسم والموبايل
                والعنوان فقط).
              </p>
              <button
                type="button"
                onClick={() => openRegisterModal("register_page")}
                className="w-full py-3 px-5 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold transition-colors cursor-pointer"
              >
                سجّل الآن واحصل على خصم 15%
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-sm text-[#2D1D13] font-bold">
                مرحباً يا {customer.firstName} ☕
              </p>
              <PushOptInCard compact={false} showManageLink={false} respectDismissal={false} />
              <div className="pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center w-full py-3 rounded-xl border border-[#D8C1A7] hover:bg-[#F5E8DA]/60 text-[#2D1D13] text-sm font-bold transition-colors"
                >
                  العودة إلى المتجر
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RegistrationForm } from "@/components/growth/RegistrationForm";
import { useCustomer } from "@/components/growth/CustomerProvider";

export default function RegisterPage() {
  const { recognized, isLoaded, customer, coupon } = useCustomer();
  const initialCheckDoneRef = useRef(false);
  const [wasAlreadyRecognized, setWasAlreadyRecognized] = useState(false);

  useEffect(() => {
    if (isLoaded && !initialCheckDoneRef.current) {
      initialCheckDoneRef.current = true;
      setWasAlreadyRecognized(recognized);
    }
  }, [isLoaded, recognized]);

  return (
    <div className="min-h-screen bg-[#FAF6F0] py-10 sm:py-16 px-4">
      <div className="max-w-lg mx-auto">
        <div className="rounded-3xl bg-white border border-[#D8C1A7] p-6 sm:p-9 shadow-warm-sm space-y-6">
          {wasAlreadyRecognized && recognized && customer ? (
            <div className="text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F5E8DA] border border-[#D8C1A7] flex items-center justify-center text-2xl">
                ☕
              </div>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-extrabold text-[#2D1D13]">
                  نورتنا تاني يا {customer.firstName} ☕
                </h1>
                <p className="text-sm text-[#594536]">
                  أنت مسجّل بالفعل في عيلة Doctor&apos;s Coffee.
                </p>
              </div>
              {coupon && (
                <div className="rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] p-5 space-y-2">
                  <span className="inline-flex px-3 py-1 rounded-full bg-[#765333] text-[#FAF6F0] text-xs font-bold">
                    {coupon.status === "issued"
                      ? `كوبونك متاح (${coupon.discountValue}%)`
                      : coupon.status === "reserved"
                      ? "كوبونك محجوز لطلب قيد التنفيذ"
                      : coupon.status === "redeemed"
                      ? "تم استخدام الكوبون"
                      : "انتهت صلاحية الكوبون"}
                  </span>
                  <div className="text-2xl font-black text-[#2D1D13] font-mono" dir="ltr">
                    {coupon.code}
                  </div>
                </div>
              )}
              <Link
                href="/shop"
                className="inline-flex items-center justify-center w-full py-3 rounded-xl bg-[#2D1D13] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold transition-colors"
              >
                ابدأ التسوق الآن
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center space-y-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F5E8DA] border border-[#D8C1A7] text-[#765333] text-xs font-bold">
                  خصم 15% ليك!
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D1D13]">
                  نورت Doctor’s Coffee ❤️
                </h1>
                <p className="text-sm text-[#594536] leading-relaxed">
                  أول طلب ليك معانا يستاهل بداية أحلى — سجّل بياناتك في ثواني واستمتع بخصم ترحيبي 15% صالح لمدة 30 يوماً.
                </p>
              </div>
              <RegistrationForm source="register_page" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

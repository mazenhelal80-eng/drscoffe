"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { PublicCouponInfo } from "@/types/commerce";

export interface RecognizedCustomerClient {
  firstName: string;
  maskedPhone?: string;
  registeredAt: string;
}

export interface AppliedCartCoupon {
  code: string;
  couponDiscountAmount: number;
  message: string;
}

interface CustomerContextValue {
  recognized: boolean;
  isLoaded: boolean;
  customer: RecognizedCustomerClient | null;
  coupon: PublicCouponInfo | null;
  storedCouponCode: string | null;
  appliedCoupon: AppliedCartCoupon | null;
  setAppliedCoupon: (coupon: AppliedCartCoupon | null) => void;
  isRegisterModalOpen: boolean;
  registerSource: "welcome_modal" | "register_page" | "returning_banner" | "checkout";
  openRegisterModal: (
    source?: "welcome_modal" | "register_page" | "returning_banner" | "checkout"
  ) => void;
  closeRegisterModal: () => void;
  refreshCustomer: () => Promise<void>;
  setRegisteredResult: (
    customer: RecognizedCustomerClient,
    coupon: PublicCouponInfo
  ) => void;
}

const CustomerContext = createContext<CustomerContextValue | null>(null);
const APPLIED_COUPON_STORAGE_KEY = "drs_applied_coupon_v1";

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [recognized, setRecognized] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [customer, setCustomer] = useState<RecognizedCustomerClient | null>(null);
  const [coupon, setCoupon] = useState<PublicCouponInfo | null>(null);
  const [storedCouponCode, setStoredCouponCode] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCouponState] = useState<AppliedCartCoupon | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [registerSource, setRegisterSource] = useState<
    "welcome_modal" | "register_page" | "returning_banner" | "checkout"
  >("welcome_modal");

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(APPLIED_COUPON_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { code?: unknown };
        if (parsed && typeof parsed.code === "string" && parsed.code.trim()) {
          // NEVER trust discount amounts from sessionStorage — keep only the code
          // so CartCouponBox / Checkout MUST revalidate against /api/coupons/validate.
          setStoredCouponCode(parsed.code.trim().toUpperCase());
        } else {
          window.sessionStorage.removeItem(APPLIED_COUPON_STORAGE_KEY);
        }
      }
    } catch {
      try {
        window.sessionStorage.removeItem(APPLIED_COUPON_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const setAppliedCoupon = useCallback((next: AppliedCartCoupon | null) => {
    setAppliedCouponState(next);
    setStoredCouponCode(next ? next.code : null);
    try {
      if (next) {
        // Persist only the code — discount amount is always computed server-side.
        window.sessionStorage.setItem(
          APPLIED_COUPON_STORAGE_KEY,
          JSON.stringify({ code: next.code })
        );
      } else {
        window.sessionStorage.removeItem(APPLIED_COUPON_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch("/api/customers/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.recognized && data?.customer) {
        setRecognized(true);
        setCustomer(data.customer);
        setCoupon(data.coupon ?? null);
      } else {
        setRecognized(false);
        setCustomer(null);
        setCoupon(null);
      }
    } catch {
      // Non-blocking
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshCustomer();
  }, [refreshCustomer]);

  const openRegisterModal = useCallback(
    (
      source: "welcome_modal" | "register_page" | "returning_banner" | "checkout" = "welcome_modal"
    ) => {
      setRegisterSource(source);
      setIsRegisterModalOpen(true);
    },
    []
  );

  const closeRegisterModal = useCallback(() => {
    setIsRegisterModalOpen(false);
  }, []);

  const setRegisteredResult = useCallback(
    (nextCustomer: RecognizedCustomerClient, nextCoupon: PublicCouponInfo) => {
      setRecognized(true);
      setCustomer(nextCustomer);
      setCoupon(nextCoupon);
      setIsLoaded(true);
    },
    []
  );

  return (
    <CustomerContext.Provider
      value={{
        recognized,
        isLoaded,
        customer,
        coupon,
        storedCouponCode,
        appliedCoupon,
        setAppliedCoupon,
        isRegisterModalOpen,
        registerSource,
        openRegisterModal,
        closeRegisterModal,
        refreshCustomer,
        setRegisteredResult,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) {
    throw new Error("useCustomer must be used inside CustomerProvider");
  }
  return ctx;
}

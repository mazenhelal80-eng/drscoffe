"use client";

import React from "react";

interface AdminBannerProps {
  tone: "info" | "success" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
  onDismiss?: () => void;
}

const BANNER_STYLES: Record<AdminBannerProps["tone"], string> = {
  info: "bg-[#F5E8DA]/70 border-[#D8C1A7] text-[#2D1D13]",
  success: "bg-emerald-50 border-emerald-200 text-emerald-900",
  warning: "bg-amber-50 border-amber-200 text-amber-950",
  error: "bg-red-50 border-red-200 text-red-800",
};

export function AdminBanner({ tone, title, children, onDismiss }: AdminBannerProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`p-3.5 sm:p-4 rounded-2xl border text-xs sm:text-sm leading-relaxed flex items-start justify-between gap-3 ${BANNER_STYLES[tone]}`}
    >
      <div className="space-y-0.5">
        {title && <p className="font-bold">{title}</p>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق التنبيه"
          className="px-2 py-0.5 rounded-lg hover:bg-black/5 text-xs font-bold shrink-0 cursor-pointer"
        >
          ✕
        </button>
      )}
    </div>
  );
}

interface AdminConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AdminConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: AdminConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-[#FAF6F0] border border-[#D8C1A7] p-6 shadow-2xl space-y-4 text-right">
        <div className="space-y-1.5">
          <h3 className="text-lg font-extrabold text-[#2D1D13]">{title}</h3>
          <p className="text-sm text-[#594536] leading-relaxed">{description}</p>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-white border border-[#D8C1A7] text-[#2D1D13] text-xs font-bold hover:bg-[#F5E8DA] disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50 cursor-pointer ${
              danger
                ? "bg-red-700 hover:bg-red-800"
                : "bg-[#2D1D13] hover:bg-[#765333]"
            }`}
          >
            {busy ? "جاري التنفيذ..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

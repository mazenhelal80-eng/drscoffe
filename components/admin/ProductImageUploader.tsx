"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_DIMENSION = 1400;

interface ProductImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  label?: string;
}

/**
 * Optimizes large images client-side while preserving exact aspect ratio,
 * before uploading permanently to Supabase Storage.
 */
async function optimizeImageFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    const { naturalWidth: w, naturalHeight: h } = img;
    if (w <= MAX_DIMENSION && h <= MAX_DIMENSION && file.size <= 1.2 * 1024 * 1024) {
      return file;
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputType = file.type === "image/png" ? "image/png" : "image/webp";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.86)
    );
    if (!blob || blob.size >= file.size) return file;

    const ext = outputType === "image/png" ? "png" : "webp";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${ext}`, { type: outputType });
  } catch {
    return file;
  }
}

export default function ProductImageUploader({
  value,
  onChange,
  folder = "products",
  label = "صورة المنتج الرئيسية",
}: ProductImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = async (rawFile: File) => {
    setError(null);

    if (!ALLOWED_TYPES.includes(rawFile.type)) {
      setError("صيغة الصورة غير مدعومة. يرجى اختيار صورة JPG أو PNG أو WEBP.");
      return;
    }

    if (rawFile.size > MAX_SIZE_BYTES) {
      setError("حجم الصورة كبير جداً. الحد الأقصى المسموح هو 5 ميجابايت.");
      return;
    }

    setUploading(true);
    setProgress(15);

    try {
      const optimized = await optimizeImageFile(rawFile);
      setProgress(35);

      const formData = new FormData();
      formData.append("file", optimized);
      formData.append("folder", folder);

      // Use XHR to report real upload progress
      const resultUrl = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/admin/upload");

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            const pct = Math.round(35 + (evt.loaded / evt.total) * 60);
            setProgress(Math.min(pct, 95));
          }
        };

        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && data.url) {
              resolve(data.url);
            } else {
              reject(new Error(data.message || "فشل رفع الصورة إلى الخادم."));
            }
          } catch {
            reject(new Error("استجابة غير صالحة من الخادم أثناء رفع الصورة."));
          }
        };

        xhr.onerror = () => reject(new Error("تعذر الاتصال بالخادم أثناء رفع الصورة."));
        xhr.send(formData);
      });

      setProgress(100);
      onChange(resultUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء رفع الصورة.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-bold text-[#2D1D13]">{label}</label>

      {/* Hidden native inputs: Gallery/File Picker + Mobile Camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileSelect}
        className="hidden"
        data-testid="product-image-file-input"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelect}
        className="hidden"
        data-testid="product-image-camera-input"
      />

      {value ? (
        <div className="rounded-2xl border border-[#D8C1A7] bg-white p-3.5 space-y-3">
          <div className="relative h-56 sm:h-64 w-full rounded-xl overflow-hidden bg-[#FAF6F0] border border-[#E2CFBC] flex items-center justify-center p-2">
            <Image
              src={value}
              alt="معاينة صورة المنتج"
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-contain p-1.5"
              unoptimized={value.startsWith("http")}
            />
            {uploading && (
              <div className="absolute inset-0 bg-[#2D1D13]/70 flex flex-col items-center justify-center gap-2 text-[#FAF6F0]">
                <span className="text-sm font-bold">جاري رفع الصورة... {progress}%</span>
                <div className="w-40 h-2 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-[#A87545] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-xl bg-[#F5E8DA] hover:bg-[#765333] text-[#2D1D13] hover:text-[#FAF6F0] text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              استبدال الصورة
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => cameraInputRef.current?.click()}
              className="sm:hidden flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#FAF6F0] border border-[#D8C1A7] text-[#2D1D13] text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              التقاط بالكاميرا
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => onChange("")}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              إزالة
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          data-testid="product-image-dropzone"
          className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all cursor-pointer space-y-3 ${
            isDragging
              ? "border-[#A87545] bg-[#F5E8DA]/80"
              : "border-[#B99A79] bg-[#FAF6F0] hover:border-[#765333] hover:bg-[#F5E8DA]/50"
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[#F5E8DA] text-[#765333] flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>

          {uploading ? (
            <div className="space-y-2 max-w-xs mx-auto">
              <p className="text-sm font-bold text-[#2D1D13]">جاري رفع الصورة... {progress}%</p>
              <div className="w-full h-2 rounded-full bg-[#D8C1A7]/50 overflow-hidden">
                <div
                  className="h-full bg-[#765333] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-[#2D1D13]">
                  اسحب الصورة وأفلتها هنا أو اضغط للاختيار
                </p>
                <p className="text-xs sm:text-sm text-[#594536]">
                  يدعم صيغ JPG و PNG و WEBP (حتى 5 ميجابايت)
                </p>
              </div>

              <div
                className="flex flex-wrap items-center justify-center gap-2.5 pt-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  اختيار صورة من الجهاز
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="sm:hidden min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#D8C1A7] text-[#2D1D13] text-xs font-bold cursor-pointer"
                >
                  التقاط بالكاميرا
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs sm:text-sm text-red-700 font-semibold bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
          {error}
        </p>
      )}
    </div>
  );
}

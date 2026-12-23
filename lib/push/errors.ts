// ==============================================================================
// DR's Coffee — Safe Web Push Error Classification & Arabic Diagnostics
// File: lib/push/errors.ts
// Maps web-push / crypto / HTTP Push Service errors into safe, redacted
// categories for database logging, retry decisions, and Admin UI display.
// NEVER leaks private keys, auth secrets, or full subscription endpoints.
// ==============================================================================

export type PushErrorCategory =
  | "VAPID_CONFIGURATION_ERROR"
  | "INVALID_SUBSCRIPTION"
  | "PUSH_SERVICE_RATE_LIMIT"
  | "PUSH_SERVICE_TEMPORARY_ERROR"
  | "PAYLOAD_ENCRYPTION_ERROR"
  | "UNKNOWN_PUSH_ERROR";

export interface ClassifiedPushError {
  category: PushErrorCategory;
  httpStatus: number | null;
  safeMessage: string;
  arabicExplanation: string;
  retryable: boolean;
  shouldDeactivateSubscription: boolean;
  deactivateStatus: "expired" | "failed" | null;
}

const CATEGORY_META: Record<
  PushErrorCategory,
  { arabicExplanation: string; retryable: boolean; safeMessage: string }
> = {
  VAPID_CONFIGURATION_ERROR: {
    safeMessage: "VAPID key pair, subject, or Push Service authentication rejected",
    arabicExplanation:
      "خطأ في إعدادات أو تطابق مفاتيح VAPID مع خدمة الدفع. لم يتم تعطيل اشتراك العميل ولا يُنصح بإعادة المحاولة قبل مراجعة الإعدادات.",
    retryable: false,
  },
  INVALID_SUBSCRIPTION: {
    safeMessage: "Push subscription expired, removed, or has invalid P-256 encryption keys",
    arabicExplanation:
      "اشتراك المتصفح منتهٍ أو غير صالح (أو مفاتيح التشفير P-256 تالفة). تم تعطيل هذا الاشتراك تلقائياً ويجب إعادة التفعيل من المتصفح.",
    retryable: false,
  },
  PUSH_SERVICE_RATE_LIMIT: {
    safeMessage: "Push service rate-limited the request (HTTP 429)",
    arabicExplanation:
      "خدمة الدفع فرضت حداً مؤقتاً لمعدل الإرسال (HTTP 429). الاشتراك سليم ويمكن إعادة المحاولة لاحقاً بعد فترة تهدئة.",
    retryable: true,
  },
  PUSH_SERVICE_TEMPORARY_ERROR: {
    safeMessage: "Temporary Push Service or network error (5xx / timeout)",
    arabicExplanation:
      "خطأ مؤقت في خدمة الدفع أو الاتصال بالشبكة. الاشتراك سليم ويمكن إعادة المحاولة بأمان.",
    retryable: true,
  },
  PAYLOAD_ENCRYPTION_ERROR: {
    safeMessage: "Notification payload encryption or size error (HTTP 413 / crypto)",
    arabicExplanation:
      "تعذّر تشفير محتوى الإشعار أو تجاوز الحد الأقصى لحجم الرسالة. لم يتم تعطيل اشتراك العميل.",
    retryable: false,
  },
  UNKNOWN_PUSH_ERROR: {
    safeMessage: "Unexpected error while delivering push notification",
    arabicExplanation:
      "حدث خطأ غير متوقع أثناء التواصل مع خدمة الدفع. راجع رمز HTTP وحاول مجدداً عند الحاجة.",
    retryable: true,
  },
};

export function classifyWebPushError(err: unknown): ClassifiedPushError {
  const rec = (err && typeof err === "object" ? err : {}) as {
    statusCode?: unknown;
    code?: unknown;
    name?: unknown;
    message?: unknown;
    body?: unknown;
  };

  const httpStatus = typeof rec.statusCode === "number" ? rec.statusCode : null;
  const errCode = typeof rec.code === "string" ? rec.code : "";
  const rawMsg = typeof rec.message === "string" ? rec.message : "";
  const rawBody = typeof rec.body === "string" ? rec.body : "";
  const combined = `${errCode} ${rawMsg} ${rawBody}`.toLowerCase();

  // 1. Permanent invalid/expired subscription from Push Service (404 / 410)
  if (httpStatus === 404 || httpStatus === 410) {
    return {
      category: "INVALID_SUBSCRIPTION",
      httpStatus,
      safeMessage: `Push service returned HTTP ${httpStatus} (subscription gone/unregistered)`,
      arabicExplanation:
        httpStatus === 410
          ? "انتهت صلاحية اشتراك المتصفح أو ألغى المستخدم الإذن (HTTP 410). تم تعطيل الاشتراك تلقائياً."
          : "رابط اشتراك المتصفح غير موجود لدى خدمة الدفع (HTTP 404). تم تعطيل الاشتراك تلقائياً.",
      retryable: false,
      shouldDeactivateSubscription: true,
      deactivateStatus: "expired",
    };
  }

  // 2. Invalid subscription ECDH P-256 public key or auth key before HTTP request
  if (
    errCode === "ERR_CRYPTO_ECDH_INVALID_PUBLIC_KEY" ||
    combined.includes("public key is not valid for specified curve") ||
    combined.includes("p256dh") ||
    combined.includes("subscription auth") ||
    combined.includes("invalid subscription")
  ) {
    return {
      category: "INVALID_SUBSCRIPTION",
      httpStatus,
      safeMessage: "Subscription p256dh/auth key is cryptographically invalid for P-256 curve",
      arabicExplanation:
        "مفتاح تشفير اشتراك المتصفح (p256dh/auth) غير صالح لمنحنى P-256 (فشل قبل الوصول لخدمة الدفع). تم تعطيل الاشتراك غير الصالح.",
      retryable: false,
      shouldDeactivateSubscription: true,
      deactivateStatus: "failed",
    };
  }

  // 3. VAPID configuration / authentication errors (401 / 403 / VAPID key mismatch)
  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    combined.includes("vapid") ||
    combined.includes("jwt") ||
    combined.includes("unauthorized") ||
    combined.includes("subject") ||
    combined.includes("public key mismatch")
  ) {
    return {
      category: "VAPID_CONFIGURATION_ERROR",
      httpStatus,
      safeMessage: httpStatus
        ? `Push service rejected VAPID authentication (HTTP ${httpStatus})`
        : "Invalid VAPID configuration or key mismatch",
      arabicExplanation: CATEGORY_META.VAPID_CONFIGURATION_ERROR.arabicExplanation,
      retryable: false,
      shouldDeactivateSubscription: false,
      deactivateStatus: null,
    };
  }

  // 4. Push Service rate limit (HTTP 429)
  if (httpStatus === 429) {
    return {
      category: "PUSH_SERVICE_RATE_LIMIT",
      httpStatus,
      safeMessage: CATEGORY_META.PUSH_SERVICE_RATE_LIMIT.safeMessage,
      arabicExplanation: CATEGORY_META.PUSH_SERVICE_RATE_LIMIT.arabicExplanation,
      retryable: true,
      shouldDeactivateSubscription: false,
      deactivateStatus: null,
    };
  }

  // 5. Payload too large (413) or local encryption error (never deactivate valid subscription)
  if (
    httpStatus === 413 ||
    errCode.startsWith("ERR_CRYPTO_") ||
    combined.includes("encrypt") ||
    combined.includes("payload")
  ) {
    return {
      category: "PAYLOAD_ENCRYPTION_ERROR",
      httpStatus,
      safeMessage: httpStatus === 413 ? "Push payload exceeded 4KB limit (HTTP 413)" : "Push payload encryption failed",
      arabicExplanation: CATEGORY_META.PAYLOAD_ENCRYPTION_ERROR.arabicExplanation,
      retryable: false,
      shouldDeactivateSubscription: false,
      deactivateStatus: null,
    };
  }

  // 6. Temporary Push Service 5xx or transient network errors
  if (
    (httpStatus !== null && httpStatus >= 500) ||
    errCode === "ETIMEDOUT" ||
    errCode === "ECONNRESET" ||
    errCode === "ENOTFOUND" ||
    errCode === "EAI_AGAIN" ||
    errCode === "ECONNREFUSED"
  ) {
    return {
      category: "PUSH_SERVICE_TEMPORARY_ERROR",
      httpStatus,
      safeMessage: httpStatus
        ? `Push service returned temporary HTTP ${httpStatus}`
        : `Transient network error (${errCode || "timeout"})`,
      arabicExplanation: CATEGORY_META.PUSH_SERVICE_TEMPORARY_ERROR.arabicExplanation,
      retryable: true,
      shouldDeactivateSubscription: false,
      deactivateStatus: null,
    };
  }

  // 7. Fallback unknown error
  return {
    category: "UNKNOWN_PUSH_ERROR",
    httpStatus,
    safeMessage: httpStatus ? `Push service returned HTTP ${httpStatus}` : "Unknown push delivery error",
    arabicExplanation: CATEGORY_META.UNKNOWN_PUSH_ERROR.arabicExplanation,
    retryable: true,
    shouldDeactivateSubscription: false,
    deactivateStatus: null,
  };
}

/**
 * Maps stored database error_code (including legacy Phase 2 codes) to safe Admin UI metadata.
 */
export function getStoredErrorMeta(errorCode: string | null): {
  category: PushErrorCategory;
  arabicExplanation: string;
  retryable: boolean;
} {
  if (!errorCode) {
    return {
      category: "UNKNOWN_PUSH_ERROR",
      arabicExplanation: CATEGORY_META.UNKNOWN_PUSH_ERROR.arabicExplanation,
      retryable: true,
    };
  }

  if (errorCode in CATEGORY_META) {
    const cat = errorCode as PushErrorCategory;
    return {
      category: cat,
      arabicExplanation: CATEGORY_META[cat].arabicExplanation,
      retryable: CATEGORY_META[cat].retryable,
    };
  }

  if (errorCode === "GONE_410" || errorCode === "NOT_FOUND_404" || errorCode === "SUBSCRIPTION_INACTIVE") {
    return {
      category: "INVALID_SUBSCRIPTION",
      arabicExplanation: CATEGORY_META.INVALID_SUBSCRIPTION.arabicExplanation,
      retryable: false,
    };
  }
  if (errorCode === "RATE_LIMITED_429") {
    return {
      category: "PUSH_SERVICE_RATE_LIMIT",
      arabicExplanation: CATEGORY_META.PUSH_SERVICE_RATE_LIMIT.arabicExplanation,
      retryable: true,
    };
  }
  if (errorCode.startsWith("PUSH_PROVIDER_5")) {
    return {
      category: "PUSH_SERVICE_TEMPORARY_ERROR",
      arabicExplanation: CATEGORY_META.PUSH_SERVICE_TEMPORARY_ERROR.arabicExplanation,
      retryable: true,
    };
  }

  return {
    category: "UNKNOWN_PUSH_ERROR",
    arabicExplanation: CATEGORY_META.UNKNOWN_PUSH_ERROR.arabicExplanation,
    retryable: true,
  };
}

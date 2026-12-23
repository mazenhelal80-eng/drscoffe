// ==============================================================================
// DR's Coffee — Africa/Cairo Date Range & Comparison Utilities
// File: lib/analytics/cairo-range.ts
// Computes exact Africa/Cairo calendar boundaries (handles DST safely via Intl)
// for Today, Yesterday, Last 7 Days, Last 30 Days, This Month, and Custom.
// ==============================================================================

export type DateRangePreset =
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "this_month"
  | "custom";

export interface ResolvedCairoRange {
  preset: DateRangePreset;
  startIso: string;
  endIso: string;
  prevStartIso: string;
  prevEndIso: string;
  labelAr: string;
  cairoFromDate: string; // YYYY-MM-DD
  cairoToDate: string; // YYYY-MM-DD
}

const CAIRO_TZ = "Africa/Cairo";

/**
 * Returns YYYY-MM-DD in Africa/Cairo for a given instant.
 */
export function getCairoDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

/**
 * Converts a Cairo local calendar date YYYY-MM-DD at 00:00:00 Africa/Cairo into a UTC Date.
 */
export function cairoMidnightToUtc(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return new Date();
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);

  // Start with UTC midnight guess and adjust by Africa/Cairo offset at that instant
  const utcGuess = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
  const cairoParts = new Intl.DateTimeFormat("en-US", {
    timeZone: CAIRO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(utcGuess);

  const cy = Number(cairoParts.find((p) => p.type === "year")?.value ?? y);
  const cm = Number(cairoParts.find((p) => p.type === "month")?.value ?? m);
  const cd = Number(cairoParts.find((p) => p.type === "day")?.value ?? d);
  const ch = Number(cairoParts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const cmin = Number(cairoParts.find((p) => p.type === "minute")?.value ?? 0);
  const csec = Number(cairoParts.find((p) => p.type === "second")?.value ?? 0);

  const asUtc = Date.UTC(cy, cm - 1, cd, ch, cmin, csec);
  const offsetMs = asUtc - utcGuess.getTime();
  return new Date(utcGuess.getTime() - offsetMs);
}

function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function resolveCairoDateRange(params: {
  preset?: string | null;
  from?: string | null;
  to?: string | null;
}): ResolvedCairoRange {
  const todayCairo = getCairoDateString(new Date());
  const rawPreset = (params.preset || "30d").toLowerCase();

  let preset: DateRangePreset = "30d";
  if (
    rawPreset === "today" ||
    rawPreset === "yesterday" ||
    rawPreset === "7d" ||
    rawPreset === "30d" ||
    rawPreset === "this_month" ||
    rawPreset === "custom"
  ) {
    preset = rawPreset;
  }

  let fromStr = todayCairo;
  let toStr = todayCairo; // inclusive calendar day
  let labelAr = "آخر 30 يوماً";

  if (preset === "today") {
    fromStr = todayCairo;
    toStr = todayCairo;
    labelAr = "اليوم";
  } else if (preset === "yesterday") {
    const yest = shiftDateString(todayCairo, -1);
    fromStr = yest;
    toStr = yest;
    labelAr = "أمس";
  } else if (preset === "7d") {
    fromStr = shiftDateString(todayCairo, -6);
    toStr = todayCairo;
    labelAr = "آخر 7 أيام";
  } else if (preset === "30d") {
    fromStr = shiftDateString(todayCairo, -29);
    toStr = todayCairo;
    labelAr = "آخر 30 يوماً";
  } else if (preset === "this_month") {
    fromStr = `${todayCairo.slice(0, 7)}-01`;
    toStr = todayCairo;
    labelAr = "هذا الشهر";
  } else if (preset === "custom") {
    const validFrom = params.from && /^\d{4}-\d{2}-\d{2}$/.test(params.from) ? params.from : shiftDateString(todayCairo, -29);
    const validTo = params.to && /^\d{4}-\d{2}-\d{2}$/.test(params.to) ? params.to : todayCairo;
    if (validFrom <= validTo) {
      fromStr = validFrom;
      toStr = validTo;
    } else {
      fromStr = validTo;
      toStr = validFrom;
    }
    labelAr = `${fromStr} → ${toStr}`;
  }

  const startDate = cairoMidnightToUtc(fromStr);
  const endDate = cairoMidnightToUtc(shiftDateString(toStr, 1)); // exclusive upper bound
  const spanMs = Math.max(24 * 60 * 60 * 1000, endDate.getTime() - startDate.getTime());
  const prevEndDate = startDate;
  const prevStartDate = new Date(startDate.getTime() - spanMs);

  return {
    preset,
    startIso: startDate.toISOString(),
    endIso: endDate.toISOString(),
    prevStartIso: prevStartDate.toISOString(),
    prevEndIso: prevEndDate.toISOString(),
    labelAr,
    cairoFromDate: fromStr,
    cairoToDate: toStr,
  };
}

export function computePercentDelta(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null; // null = "جديد" (cannot divide by zero)
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

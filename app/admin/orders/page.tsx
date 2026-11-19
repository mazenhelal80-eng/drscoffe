"use client";

// ==============================================================================
// DR's Coffee — Admin & Branch Operations Order Management
// File: app/admin/orders/page.tsx
// Responsive operations interface optimized for mobile, branch tablet & desktop.
// ==============================================================================

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface OrderItem {
  id: string;
  product_name_ar_snapshot: string;
  variant_label_ar_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
  line_total: number;
}

interface Order {
  id: string;
  order_number: string;
  customer_name_snapshot: string;
  customer_phone_snapshot: string;
  delivery_address: string;
  delivery_notes: string | null;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  delivery_fee: number | null;
  delivery_fee_confirmed: boolean;
  total: number | null;
  cancellation_reason: string | null;
  created_at: string;
  order_items: OrderItem[];
}

const STATUS_FILTERS = [
  { key: "all", label: "كل الطلبات" },
  { key: "pending_review", label: "قيد المراجعة" },
  { key: "confirmed", label: "تم التأكيد" },
  { key: "preparing", label: "جاري التحضير" },
  { key: "out_for_delivery", label: "مع المندوب" },
  { key: "delivered", label: "تم التسليم" },
  { key: "cancelled", label: "ملغاة" },
];

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Action dialog states
  const [activeModalOrder, setActiveModalOrder] = useState<Order | null>(null);
  const [modalType, setModalType] = useState<"confirm" | "cancel" | null>(null);
  const [deliveryFeeInput, setDeliveryFeeInput] = useState("15");
  const [cancelReasonInput, setCancelReasonInput] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/admin/login");
      router.refresh();
    } catch {
      router.push("/admin/login");
    }
  };

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "فشل تحميل الطلبات.");
      }

      setOrders(result.orders || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ أثناء تحميل الطلبات.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Handle Status Update Actions
  const handleUpdateStatus = async (orderId: string, status: string, reason?: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "update_status", status, reason }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "فشل تحديث الحالة.");
      }
      await fetchOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "فشل تحديث الحالة.");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Confirm Order with Manual Delivery Fee
  const handleConfirmOrder = async () => {
    if (!activeModalOrder) return;
    setActionLoading(true);
    try {
      const fee = parseFloat(deliveryFeeInput);
      const res = await fetch(`/api/admin/orders/${activeModalOrder.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "confirm_order", deliveryFee: fee }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "فشل تأكيد الطلب.");
      }
      setActiveModalOrder(null);
      await fetchOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "فشل تأكيد الطلب.");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Cancel Order
  const handleCancelOrder = async () => {
    if (!activeModalOrder || !cancelReasonInput.trim()) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${activeModalOrder.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "cancel_order", reason: cancelReasonInput.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "فشل إلغاء الطلب.");
      }
      setActiveModalOrder(null);
      await fetchOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "فشل إلغاء الطلب.");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Mark Payment Collected
  const handleCollectPayment = async (orderId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "collect_payment" }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "فشل تحديث حالة الدفع.");
      }
      await fetchOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "فشل تحديث حالة الدفع.");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending_review":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">قيد المراجعة</span>;
      case "confirmed":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">تم التأكيد</span>;
      case "preparing":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-900 border border-purple-300">جاري التحضير</span>;
      case "out_for_delivery":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">مع المندوب</span>;
      case "delivered":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">تم التسليم ✓</span>;
      case "cancelled":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-900 border border-red-300">ملغي ✗</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-20">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-surface-raised border-b border-border-default px-4 sm:px-8 py-3.5 shadow-warm-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-black text-palette-dark-espresso hover:text-palette-coffee-brown">
            DR&apos;s Coffee
          </Link>
          <span className="text-border-default">|</span>
          <h1 className="text-sm sm:text-base font-bold text-palette-dark-espresso">
            لوحة إدارة الطلبات (الفرع)
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/products"
            className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-base text-xs font-semibold text-palette-roasted-brown hover:bg-surface-raised transition-colors"
          >
            ☕ قائمة الأصناف
          </Link>
          <button
            onClick={() => fetchOrders()}
            className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-base text-xs font-semibold text-palette-roasted-brown hover:bg-surface-raised transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>🔄</span>
            <span>تحديث</span>
          </button>
          <button
            onClick={handleSignOut}
            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100 transition-colors cursor-pointer"
          >
            تسجيل خروج
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Filters and Search Bar */}
        <div className="bg-surface-raised rounded-2xl border border-border-default p-4 sm:p-5 shadow-warm-xs mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            {/* Search Input */}
            <div className="w-full sm:max-w-md">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث برقم الطلب، اسم العميل، أو الهاتف..."
                className="w-full px-4 py-2 rounded-xl border border-border-default bg-surface-base text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown text-right"
              />
            </div>
            {/* Quick Status Count */}
            <div className="text-xs text-palette-latte font-medium">
              إجمالي المعروض: <strong>{orders.length}</strong> طلب
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {STATUS_FILTERS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-palette-coffee-brown text-palette-soft-cream shadow-warm-xs"
                    : "bg-surface-base text-palette-roasted-brown hover:bg-palette-warm-beige/40 border border-border-subtle"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 mb-6 flex items-center gap-2">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <div className="p-12 text-center text-sm text-palette-latte">
            جاري تحميل طلبات الفرع...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-surface-raised rounded-2xl border border-border-default p-12 text-center text-palette-roasted-brown shadow-warm-xs space-y-2">
            <div className="text-2xl">☕</div>
            <div className="font-bold text-sm">لا توجد طلبات تطابق هذا التصنيف حالياً.</div>
            <p className="text-xs text-palette-latte">
              ستظهر الطلبات الجديدة هنا فور قيام العملاء بتسجيل طلباتهم من المتجر.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface-raised rounded-2xl border border-border-default p-5 shadow-warm-xs space-y-4 hover:border-palette-coffee-brown/40 transition-colors"
              >
                {/* Header: Order Number & Status */}
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <div>
                    <div className="text-xs text-palette-latte">رقم الطلب</div>
                    <div className="text-base font-black text-palette-dark-espresso font-mono" dir="ltr">
                      {order.order_number}
                    </div>
                  </div>
                  <div>{getStatusBadge(order.status)}</div>
                </div>

                {/* Customer Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-palette-roasted-brown">
                  <div>
                    <span className="text-palette-latte block">العميل:</span>
                    <strong className="text-palette-dark-espresso text-sm">{order.customer_name_snapshot}</strong>
                  </div>
                  <div>
                    <span className="text-palette-latte block">الهاتف المحمول:</span>
                    <a
                      href={`tel:${order.customer_phone_snapshot}`}
                      className="font-bold text-palette-coffee-brown hover:underline inline-flex items-center gap-1"
                      dir="ltr"
                    >
                      <span>📞</span>
                      <span>{order.customer_phone_snapshot}</span>
                    </a>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-palette-latte block">عنوان التوصيل:</span>
                    <span className="text-palette-dark-espresso">{order.delivery_address}</span>
                  </div>
                  {order.delivery_notes && (
                    <div className="sm:col-span-2 p-2 rounded-lg bg-palette-warm-beige/30 border border-palette-coffee-brown/10 text-palette-dark-espresso">
                      <span className="font-bold">ملاحظات:</span> {order.delivery_notes}
                    </div>
                  )}
                </div>

                {/* Order Items Snapshot */}
                <div className="p-3 rounded-xl bg-surface-base border border-border-subtle space-y-2 text-xs">
                  <div className="font-bold text-palette-dark-espresso">المنتجات المطلوبة:</div>
                  <div className="divide-y divide-border-subtle/60">
                    {order.order_items?.map((item) => (
                      <div key={item.id} className="py-1.5 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-palette-dark-espresso">
                            {item.product_name_ar_snapshot}
                          </span>{" "}
                          <span className="text-palette-latte">({item.variant_label_ar_snapshot} × {item.quantity})</span>
                        </div>
                        <span className="font-bold text-palette-dark-espresso">{item.line_total} ج.م</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="flex flex-wrap items-center justify-between text-xs pt-2 border-t border-border-subtle text-palette-roasted-brown">
                  <div>
                    <span>مجموع البن: </span>
                    <strong className="text-palette-dark-espresso">{order.subtotal} ج.م</strong>
                  </div>
                  <div>
                    <span>التوصيل: </span>
                    <strong className={order.delivery_fee_confirmed ? "text-emerald-700" : "text-amber-700"}>
                      {order.delivery_fee_confirmed ? `${order.delivery_fee} ج.م` : "غير مؤكد"}
                    </strong>
                  </div>
                  <div>
                    <span>الإجمالي: </span>
                    <strong className="text-sm font-black text-palette-dark-espresso">
                      {order.total !== null ? `${order.total} ج.م` : `${order.subtotal} ج.م`}
                    </strong>
                  </div>
                </div>

                {/* Operational Action Buttons */}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  {order.status === "pending_review" && (
                    <button
                      onClick={() => {
                        setActiveModalOrder(order);
                        setModalType("confirm");
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors cursor-pointer text-center"
                    >
                      تأكيد هاتفياً وتحديد التوصيل 📞
                    </button>
                  )}

                  {order.status === "confirmed" && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, "preparing")}
                      disabled={actionLoading}
                      className="flex-1 py-2 px-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs transition-colors cursor-pointer text-center"
                    >
                      بدء التحضير والطحن ☕
                    </button>
                  )}

                  {order.status === "preparing" && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, "out_for_delivery")}
                      disabled={actionLoading}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs transition-colors cursor-pointer text-center"
                    >
                      تسليم لمندوب السادات 🛵
                    </button>
                  )}

                  {order.status === "out_for_delivery" && (
                    <button
                      onClick={() => {
                        handleUpdateStatus(order.id, "delivered");
                        handleCollectPayment(order.id);
                      }}
                      disabled={actionLoading}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer text-center"
                    >
                      تأكيد التسليم والتحصيل (COD) ✓
                    </button>
                  )}

                  {order.status !== "delivered" && order.status !== "cancelled" && (
                    <button
                      onClick={() => {
                        setActiveModalOrder(order);
                        setModalType("cancel");
                      }}
                      className="py-2 px-3 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 font-bold text-xs transition-colors cursor-pointer"
                    >
                      إلغاء ✗
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Confirmation & Delivery Fee Modal */}
      {activeModalOrder && modalType === "confirm" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-surface-raised rounded-2xl border border-border-default max-w-md w-full p-6 shadow-2xl space-y-4 text-right">
            <h3 className="text-base font-bold text-palette-dark-espresso">
              تأكيد الطلب هاتفياً ومصاريف التوصيل
            </h3>
            <p className="text-xs text-palette-roasted-brown">
              العميل: <strong>{activeModalOrder.customer_name_snapshot}</strong> ({activeModalOrder.customer_phone_snapshot})
            </p>
            <div>
              <label className="block text-xs font-bold text-palette-dark-espresso mb-1">
                مصاريف التوصيل داخل السادات (جنيه):
              </label>
              <input
                type="number"
                min="0"
                step="5"
                value={deliveryFeeInput}
                onChange={(e) => setDeliveryFeeInput(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-border-default bg-surface-base text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palette-coffee-brown"
              />
              <span className="text-[11px] text-palette-latte mt-1 block">
                الإجمالي سيصبح: {activeModalOrder.subtotal + (parseFloat(deliveryFeeInput) || 0)} جنيه
              </span>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={handleConfirmOrder}
                disabled={actionLoading}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                {actionLoading ? "جاري التأكيد..." : "تأكيد الطلب الآن"}
              </button>
              <button
                onClick={() => setActiveModalOrder(null)}
                className="py-2.5 px-4 rounded-xl border border-border-default hover:bg-surface-base text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Reason Modal */}
      {activeModalOrder && modalType === "cancel" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-surface-raised rounded-2xl border border-border-default max-w-md w-full p-6 shadow-2xl space-y-4 text-right">
            <h3 className="text-base font-bold text-palette-dark-espresso">
              إلغاء الطلب ({activeModalOrder.order_number})
            </h3>
            <div>
              <label className="block text-xs font-bold text-palette-dark-espresso mb-1">
                سبب الإلغاء (مطلوب لأغراض المراجعة):
              </label>
              <textarea
                rows={3}
                value={cancelReasonInput}
                onChange={(e) => setCancelReasonInput(e.target.value)}
                placeholder="مثال: اتصل العميل وألغى الطلب، أو الهاتف غير متاح..."
                className="w-full px-4 py-2 rounded-xl border border-border-default bg-surface-base text-xs sm:text-sm text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCancelOrder}
                disabled={actionLoading || !cancelReasonInput.trim()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? "جاري الإلغاء..." : "تأكيد الإلغاء"}
              </button>
              <button
                onClick={() => setActiveModalOrder(null)}
                className="py-2.5 px-4 rounded-xl border border-border-default hover:bg-surface-base text-xs font-semibold cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

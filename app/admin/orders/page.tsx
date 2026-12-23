"use client";

// ==============================================================================
// DR's Coffee — Admin & Branch Operations Order Management
// File: app/admin/orders/page.tsx
// Responsive operations interface optimized for mobile, branch tablet & desktop.
// ==============================================================================

import React, { useState, useEffect, useCallback } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { AdminBanner } from "@/components/admin/AdminUI";
import { getGrindOption } from "@/lib/data/products";

interface OrderItem {
  id: string;
  product_name_ar_snapshot: string;
  variant_label_ar_snapshot: string;
  grind_preference?: string | null;
  temperature_snapshot?: string | null;
  addons_snapshot?: Array<{ name_ar: string; price: number }>;
  original_unit_price_snapshot?: number | null;
  discount_amount_snapshot?: number;
  discount_label_snapshot?: string | null;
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
  discount_total?: number;
  delivery_fee: number | null;
  delivery_fee_confirmed: boolean;
  total: number | null;
  cancellation_reason: string | null;
  created_at: string;
  order_items: OrderItem[];
}

const STATUS_FILTERS = [
  { key: "all", label: "كل الطلبات" },
  { key: "awaiting_whatsapp_confirmation", label: "بانتظار تأكيد واتساب" },
  { key: "pending_review", label: "قيد المراجعة" },
  { key: "confirmed", label: "تم التأكيد" },
  { key: "preparing", label: "جاري التحضير" },
  { key: "ready", label: "جاهز" },
  { key: "out_for_delivery", label: "مع المندوب" },
  { key: "delivered", label: "تم التسليم" },
  { key: "completed", label: "مكتمل" },
  { key: "cancelled", label: "ملغاة" },
];

export default function AdminOrdersPage() {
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
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const closeActionModal = useCallback(() => {
    setActiveModalOrder(null);
    setModalType(null);
    setCancelReasonInput("");
  }, []);

  useEffect(() => {
    if (!activeModalOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeActionModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModalOrder, closeActionModal]);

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
    setFeedback(null);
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
      setFeedback({ tone: "success", text: "تم تحديث حالة الطلب بنجاح." });
      await fetchOrders();
    } catch (err: unknown) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "فشل تحديث الحالة.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Confirm Order with Manual Delivery Fee
  const handleConfirmOrder = async () => {
    if (!activeModalOrder) return;
    setActionLoading(true);
    setFeedback(null);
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
      setFeedback({ tone: "success", text: `تم تأكيد الطلب وتحديد التوصيل (${fee} ج.م) بنجاح.` });
      await fetchOrders();
    } catch (err: unknown) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "فشل تأكيد الطلب.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Cancel Order
  const handleCancelOrder = async () => {
    if (!activeModalOrder || !cancelReasonInput.trim()) return;
    setActionLoading(true);
    setFeedback(null);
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
      setFeedback({ tone: "success", text: "تم إلغاء الطلب وتحرير أي كوبون محجوز بنجاح." });
      await fetchOrders();
    } catch (err: unknown) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "فشل إلغاء الطلب.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Mark Payment Collected
  const handleCollectPayment = async (orderId: string) => {
    setActionLoading(true);
    setFeedback(null);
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
      setFeedback({ tone: "success", text: "تم تسجيل تحصيل قيمة الطلب بنجاح." });
      await fetchOrders();
    } catch (err: unknown) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "فشل تحديث حالة الدفع.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "awaiting_whatsapp_confirmation":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">بانتظار تأكيد واتساب</span>;
      case "pending_review":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">قيد المراجعة</span>;
      case "confirmed":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">تم التأكيد</span>;
      case "preparing":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-900 border border-purple-300">جاري التحضير</span>;
      case "ready":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-900 border border-teal-300">جاهز للتسليم</span>;
      case "out_for_delivery":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">مع المندوب</span>;
      case "delivered":
      case "completed":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">مكتمل ✓</span>;
      case "cancelled":
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-900 border border-red-300">ملغي ✗</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <AdminShell
      title="إدارة الطلبات الحية"
      subtitle="متابعة طلبات العملاء المسجلة، وتفاصيل الأوزان ودرجات الطحن، وتأكيد التوصيل وتحديث حالات التحضير والتسليم."
      actions={
        <button
          type="button"
          onClick={() => fetchOrders()}
          className="px-4 py-2.5 rounded-xl border border-[#D8C1A7] bg-white hover:bg-[#F5E8DA] text-sm font-bold text-[#2D1D13] transition-colors cursor-pointer"
        >
          تحديث القائمة
        </button>
      }
    >
      <div>
        {feedback && (
          <div className="mb-5">
            <AdminBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
              {feedback.text}
            </AdminBanner>
          </div>
        )}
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
                      <div key={item.id} className="py-2 flex justify-between items-start gap-2">
                        <div className="space-y-0.5">
                          <div>
                            <span className="font-semibold text-palette-dark-espresso">
                              {item.product_name_ar_snapshot}
                            </span>{" "}
                            <span className="text-palette-roasted-brown">
                              ({item.variant_label_ar_snapshot} × {item.quantity})
                            </span>
                          </div>
                          {item.grind_preference && (
                            <p className="text-[11px] text-palette-coffee-brown">
                              الطحن: {getGrindOption(item.grind_preference).labelAr}
                            </p>
                          )}
                          {item.temperature_snapshot && (
                            <p className="text-[11px] text-palette-coffee-brown">
                              التقديم: {item.temperature_snapshot === "hot" ? "ساخن (Hot)" : "مثلج (Iced)"}
                            </p>
                          )}
                          {Array.isArray(item.addons_snapshot) && item.addons_snapshot.length > 0 && (
                            <p className="text-[11px] text-palette-roasted-brown">
                              إضافات: {item.addons_snapshot.map((a) => `${a.name_ar} (+${a.price} ج.م)`).join("، ")}
                            </p>
                          )}
                          {(item.discount_amount_snapshot ?? 0) > 0 && (
                            <p className="text-[11px] text-emerald-700 font-semibold">
                              خصم مطبّق: -{item.discount_amount_snapshot} ج.م/وحدة
                              {item.discount_label_snapshot ? ` (${item.discount_label_snapshot})` : ""}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-palette-dark-espresso shrink-0">{item.line_total} ج.م</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial & Payment Summary */}
                <div className="flex flex-wrap items-center justify-between text-xs pt-2 border-t border-border-subtle text-palette-roasted-brown gap-2">
                  <div>
                    <span>إجمالي المنتجات: </span>
                    <strong className="text-palette-dark-espresso">{order.subtotal} ج.م</strong>
                  </div>
                  {(order.discount_total ?? 0) > 0 && (
                    <div className="text-emerald-700">
                      <span>إجمالي الخصم: </span>
                      <strong>-{order.discount_total} ج.م</strong>
                    </div>
                  )}
                  <div>
                    <span>التوصيل: </span>
                    <strong className={order.delivery_fee_confirmed ? "text-emerald-700" : "text-amber-700"}>
                      {order.delivery_fee_confirmed ? `${order.delivery_fee} ج.م` : "غير مؤكد"}
                    </strong>
                  </div>
                  <div>
                    <span>الدفع: </span>
                    <strong className={order.payment_status === "paid" || order.payment_status === "collected" ? "text-emerald-700" : "text-palette-dark-espresso"}>
                      {order.payment_method === "cod" ? "عند الاستلام" : order.payment_method} (
                      {order.payment_status === "paid" || order.payment_status === "collected" ? "تم التحصيل" : "غير مدفوع"}
                      )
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
                  {(order.status === "pending_review" || order.status === "awaiting_whatsapp_confirmation") && (
                    <button
                      onClick={() => {
                        setActiveModalOrder(order);
                        setModalType("confirm");
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors cursor-pointer text-center"
                    >
                      تأكيد الطلب وتحديد التوصيل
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
      </div>

      {/* Confirmation & Delivery Fee Modal */}
      {activeModalOrder && modalType === "confirm" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={closeActionModal}
        >
          <div
            className="bg-surface-raised rounded-2xl border border-border-default max-w-md w-full p-6 shadow-2xl space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-palette-dark-espresso">
                تأكيد الطلب هاتفياً ومصاريف التوصيل
              </h3>
              <button
                type="button"
                onClick={closeActionModal}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-surface-base text-lg font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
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
                type="button"
                onClick={handleConfirmOrder}
                disabled={actionLoading}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                {actionLoading ? "جاري التأكيد..." : "تأكيد الطلب الآن"}
              </button>
              <button
                type="button"
                onClick={closeActionModal}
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={closeActionModal}
        >
          <div
            className="bg-surface-raised rounded-2xl border border-border-default max-w-md w-full p-6 shadow-2xl space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-palette-dark-espresso">
                إلغاء الطلب ({activeModalOrder.order_number})
              </h3>
              <button
                type="button"
                onClick={closeActionModal}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-surface-base text-lg font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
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
                type="button"
                onClick={handleCancelOrder}
                disabled={actionLoading || !cancelReasonInput.trim()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? "جاري الإلغاء..." : "تأكيد الإلغاء"}
              </button>
              <button
                type="button"
                onClick={closeActionModal}
                className="py-2.5 px-4 rounded-xl border border-border-default hover:bg-surface-base text-xs font-semibold cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

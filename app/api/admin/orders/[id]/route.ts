// ==============================================================================
// DR's Coffee — Admin Single Order & Lifecycle Management API
// File: app/api/admin/orders/[id]/route.ts
// Handles delivery fee confirmation, status lifecycle, and audit logs.
// ==============================================================================

import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/security/auth';
import type { Database, OrderStatus } from '@/types/database';

type OrderUpdate = Database['public']['Tables']['orders']['Update'];

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_review: ['confirmed', 'preparing', 'cancelled'],
  awaiting_whatsapp_confirmation: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'ready', 'out_for_delivery', 'delivered', 'completed', 'cancelled'],
  preparing: ['ready', 'out_for_delivery', 'delivered', 'completed', 'cancelled'],
  ready: ['out_for_delivery', 'delivered', 'completed', 'cancelled'],
  out_for_delivery: ['delivered', 'completed', 'cancelled'],
  delivered: ['completed'],
  completed: [],
  cancelled: [],
};

const CONFIRMABLE_STATUSES: OrderStatus[] = [
  'pending_review',
  'awaiting_whatsapp_confirmation',
  'confirmed',
];

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;

    try {
      await requireAdmin(['super_admin', 'store_manager', 'branch_tablet']);
    } catch {
      return NextResponse.json({ error: 'UNAUTHORIZED', message: 'يرجى تسجيل الدخول بحساب الإدارة أولاً.' }, { status: 401 });
    }

    const adminClient = getAdminClient();

    // Fetch order with items
    const { data: order, error: orderErr } = await adminClient
      .from('orders')
      .select(`
        *,
        order_items (*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'الطلب غير موجود.' }, { status: 404 });
    }

    // Fetch status history timeline
    const { data: history } = await adminClient
      .from('order_status_history')
      .select('*')
      .eq('order_id', id)
      .order('created_at', { ascending: true });

    return NextResponse.json({
      success: true,
      order,
      history: history || [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ في النظام.';
    return NextResponse.json({ error: 'INTERNAL_ERROR', message }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;

    let adminUser;
    try {
      adminUser = await requireAdmin(['super_admin', 'store_manager', 'branch_tablet']);
    } catch {
      return NextResponse.json({ error: 'UNAUTHORIZED', message: 'يرجى تسجيل الدخول بحساب الإدارة أولاً.' }, { status: 401 });
    }

    const body = await request.json();
    const adminClient = getAdminClient();

    // Fetch current order state
    const { data: currentOrder, error: fetchErr } = await adminClient
      .from('orders')
      .select('id, status, subtotal, delivery_fee, total, payment_status')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !currentOrder) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'الطلب غير موجود.' }, { status: 404 });
    }

    const updateData: OrderUpdate = { updated_at: new Date().toISOString() };
    let newStatus: OrderStatus | undefined;
    let reason = body.reason || 'تحديث من لوحة التحكم';

    // 1. Confirm order with manual delivery fee
    if (body.action === 'confirm_order') {
      if (!CONFIRMABLE_STATUSES.includes(currentOrder.status)) {
        return NextResponse.json(
          {
            error: 'INVALID_STATE_TRANSITION',
            message: 'لا يمكن تأكيد طلب تم تسليمه أو إلغاؤه بالفعل.',
          },
          { status: 409 }
        );
      }
      const fee = Number(body.deliveryFee);
      if (isNaN(fee) || fee < 0) {
        return NextResponse.json(
          { error: 'INVALID_DELIVERY_FEE', message: 'يرجى تحديد مصاريف توصيل صحيحة (0 أو أكثر).' },
          { status: 400 }
        );
      }
      newStatus = 'confirmed';
      updateData.status = 'confirmed';
      updateData.delivery_fee = fee;
      updateData.delivery_fee_confirmed = true;
      updateData.total = Number(currentOrder.subtotal) + fee;
      updateData.confirmed_at = new Date().toISOString();
      reason = `تم تأكيد الطلب هاتفياً وتحديد مصاريف التوصيل: ${fee} ج.م`;
    }

    // 2. Advance Status Lifecycle
    else if (body.action === 'update_status') {
      const targetStatus: OrderStatus = body.status;
      const validStatuses: OrderStatus[] = [
        'pending_review',
        'awaiting_whatsapp_confirmation',
        'confirmed',
        'preparing',
        'ready',
        'out_for_delivery',
        'delivered',
        'completed',
        'cancelled',
      ];
      if (!validStatuses.includes(targetStatus)) {
        return NextResponse.json({ error: 'INVALID_STATUS', message: 'حالة الطلب غير صالحة.' }, { status: 400 });
      }

      if (targetStatus !== currentOrder.status) {
        const allowedNext = ALLOWED_ORDER_TRANSITIONS[currentOrder.status] || [];
        if (!allowedNext.includes(targetStatus)) {
          return NextResponse.json(
            {
              error: 'INVALID_STATE_TRANSITION',
              message: `لا يمكن تغيير حالة الطلب من "${currentOrder.status}" إلى "${targetStatus}".`,
            },
            { status: 409 }
          );
        }
      }

      newStatus = targetStatus;
      updateData.status = targetStatus;
      if (targetStatus === 'delivered' || targetStatus === 'completed') {
        updateData.delivered_at = new Date().toISOString();
      }
      reason = body.reason || `تم تغيير الحالة إلى ${targetStatus}`;
    }

    // 3. Collect COD Payment
    else if (body.action === 'collect_payment') {
      updateData.payment_status = 'collected';
      reason = 'تم تحصيل المبلغ نقداً عند الاستلام (COD)';
    }

    // 4. Cancel Order
    else if (body.action === 'cancel_order') {
      if (currentOrder.status === 'delivered' || currentOrder.status === 'completed' || currentOrder.status === 'cancelled') {
        return NextResponse.json(
          {
            error: 'INVALID_STATE_TRANSITION',
            message: 'لا يمكن إلغاء طلب تم تسليمه أو إلغاؤه بالفعل.',
          },
          { status: 409 }
        );
      }
      if (!body.reason || body.reason.trim().length < 3) {
        return NextResponse.json(
          { error: 'REASON_REQUIRED', message: 'يرجى كتابة سبب الإلغاء.' },
          { status: 400 }
        );
      }
      newStatus = 'cancelled';
      updateData.status = 'cancelled';
      updateData.cancellation_reason = body.reason.trim();
      reason = `تم إلغاء الطلب: ${body.reason.trim()}`;
    }

    // Apply Order Update
    const { error: updateErr } = await adminClient
      .from('orders')
      .update(updateData)
      .eq('id', id);

    if (updateErr) {
      console.error('Order update error:', updateErr);
      return NextResponse.json({ error: 'UPDATE_FAILED', message: updateErr.message }, { status: 400 });
    }

    // Record Audit History Entry (FIXED: live column is changed_by_user_id)
    if (newStatus && newStatus !== currentOrder.status) {
      const { error: historyErr } = await adminClient.from('order_status_history').insert({
        order_id: id,
        from_status: currentOrder.status,
        to_status: newStatus,
        changed_by_user_id: adminUser.userId,
        change_reason: reason,
      });
      if (historyErr) {
        console.error('order_status_history insert failed:', historyErr.message);
      }

      // Coupon lifecycle transitions (non-blocking if migration not applied yet)
      try {
        if (newStatus === 'delivered' || newStatus === 'completed') {
          await adminClient.rpc('redeem_order_coupon_v1', { p_order_id: id });
        } else if (newStatus === 'cancelled') {
          await adminClient.rpc('release_order_coupon_v1', { p_order_id: id });
        }
      } catch (couponErr) {
        console.error('Coupon lifecycle RPC error:', couponErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'تم تحديث الطلب بنجاح.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ في النظام.';
    return NextResponse.json({ error: 'INTERNAL_ERROR', message }, { status: 500 });
  }
}

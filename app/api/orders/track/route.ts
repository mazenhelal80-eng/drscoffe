// ==============================================================================
// DR's Coffee — Customer Order Tracking API Route
// File: app/api/orders/track/route.ts
// Secure order status lookup via tracking token hash without leaking private PII.
// ==============================================================================

import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { hashTrackingToken, verifyTrackingToken } from '@/lib/security/tracking';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get('orderNumber')?.trim();
    const token = searchParams.get('token')?.trim();

    // 1. Rate Limiting: 20 tracking queries per minute per IP
    const clientIp = getClientIp(request.headers);
    const rateLimit = checkRateLimit(`order_track:${clientIp}`, {
      limit: 20,
      windowSeconds: 60,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'تم تجاوز عدد محاولات التتبع. يرجى المحاولة بعد دقيقة.',
          resetSeconds: rateLimit.resetSeconds,
        },
        { status: 429 }
      );
    }

    if (!orderNumber || !token) {
      return NextResponse.json(
        { error: 'MISSING_PARAMS', message: 'يرجى توفير رقم الطلب ورمز التتبع.' },
        { status: 400 }
      );
    }

    // 2. Check Database Readiness
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error: 'DATABASE_NOT_CONFIGURED',
          message: 'قاعدة البيانات غير متصلة حالياً.',
        },
        { status: 503 }
      );
    }

    const tokenHash = hashTrackingToken(token);
    const adminClient = getAdminClient();

    // 3. Query order by order_number and tracking_token_hash
    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .select(`
        id,
        order_number,
        tracking_token_hash,
        customer_name_snapshot,
        customer_phone_snapshot,
        delivery_address,
        delivery_notes,
        status,
        payment_method,
        payment_status,
        subtotal,
        delivery_fee,
        delivery_fee_confirmed,
        total,
        created_at
      `)
      .eq('order_number', orderNumber)
      .eq('tracking_token_hash', tokenHash)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'لم يتم العثور على الطلب المطلوب أو رمز التتبع غير صحيح.' },
        { status: 404 }
      );
    }

    // Double-check constant-time hash comparison
    if (!verifyTrackingToken(token, order.tracking_token_hash)) {
      return NextResponse.json(
        { error: 'NOT_FOUND', message: 'لم يتم العثور على الطلب المطلوب أو رمز التتبع غير صحيح.' },
        { status: 404 }
      );
    }

    // 4. Fetch Order Items Snapshots
    const { data: items } = await adminClient
      .from('order_items')
      .select(`
        id,
        product_name_ar_snapshot,
        product_name_en_snapshot,
        variant_label_ar_snapshot,
        unit_price_snapshot,
        quantity,
        line_total
      `)
      .eq('order_id', order.id);

    // 5. Mask Customer Phone (e.g. 010****5678)
    const rawPhone = order.customer_phone_snapshot || '';
    const maskedPhone =
      rawPhone.length === 11
        ? `${rawPhone.slice(0, 3)}****${rawPhone.slice(7)}`
        : rawPhone;

    // 6. Return sanitized tracking payload
    return NextResponse.json({
      success: true,
      order: {
        orderNumber: order.order_number,
        status: order.status,
        customerName: order.customer_name_snapshot,
        maskedPhone,
        deliveryAddress: order.delivery_address,
        deliveryNotes: order.delivery_notes,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        subtotal: order.subtotal,
        deliveryFee: order.delivery_fee,
        deliveryFeeConfirmed: order.delivery_fee_confirmed,
        total: order.total,
        createdAt: order.created_at,
        items: items || [],
      },
    });
  } catch (err: unknown) {
    console.error('Unhandled tracking error:', err);
    const message = err instanceof Error ? err.message : 'حدث خطأ في جلب بيانات التتبع.';
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message },
      { status: 500 }
    );
  }
}

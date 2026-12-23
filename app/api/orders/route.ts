// ==============================================================================
// DR's Coffee — Order Placement API Route
// File: app/api/orders/route.ts
// Handles trusted order submission via PostgreSQL RPC create_order_v1.
// ==============================================================================

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAdminClient } from '@/lib/supabase/admin';
import { generateTrackingToken, hashTrackingToken } from '@/lib/security/tracking';
import { checkDurableRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { normalizeCouponCode, normalizeEgyptianPhone } from '@/lib/validation/customer';
import { ATTRIBUTION_COOKIE_NAME, verifyAttributionToken } from '@/lib/push/validation';

interface OrderCreationResult {
  orderId: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  discountTotal?: number;
  couponApplied?: boolean;
  couponCode?: string | null;
  couponDiscountTotal?: number;
  couponReason?: string | null;
  deliveryFee: number | null;
  total: number | null;
  createdAt: string;
}

interface RequestItem {
  productId: string;
  variantId?: string;
  variantKey: string;
  grindPreference?: string;
  temperature?: string;
  addonIds?: string[];
  quantity: number;
}

const PHONE_REGEX = /^01[0125][0-9]{8}$/;

export async function POST(request: Request) {
  try {
    // 1. Durable Rate Limiting Check: max 5 orders per 10 minutes per IP
    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkDurableRateLimit(`order_submit:${clientIp}`, {
      limit: 5,
      windowSeconds: 600,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'تم تجاوز الحد الأقصى للمحاولات. يرجى الانتظار بضع دقائق قبل إرسال طلب جديد.',
          resetSeconds: rateLimit.resetSeconds,
        },
        { status: 429 }
      );
    }

    // 2. Parse & Validate Payload
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'INVALID_JSON', message: 'صيغة البيانات غير صحيحة.' },
        { status: 400 }
      );
    }

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? normalizeEgyptianPhone(body.customerPhone) : '';
    const deliveryAddress = typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
    const deliveryNotes = typeof body.deliveryNotes === 'string' ? body.deliveryNotes.trim() : null;
    const couponCode = typeof body.couponCode === 'string' ? normalizeCouponCode(body.couponCode) : null;
    const items = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerName.length < 3) {
      return NextResponse.json(
        { error: 'INVALID_NAME', message: 'يرجى إدخال اسم العميل بالكامل (3 أحرف على الأقل).' },
        { status: 400 }
      );
    }

    if (!customerPhone || !PHONE_REGEX.test(customerPhone)) {
      return NextResponse.json(
        {
          error: 'INVALID_PHONE',
          message: 'يرجى إدخال رقم هاتف محمول مصري صحيح (11 رقماً يبدأ بـ 010 أو 011 أو 012 أو 015).',
        },
        { status: 400 }
      );
    }

    if (!deliveryAddress || deliveryAddress.length < 5) {
      return NextResponse.json(
        {
          error: 'INVALID_ADDRESS',
          message: 'يرجى إدخال عنوان التوصيل بالتفصيل داخل مدينة السادات (5 أحرف على الأقل).',
        },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'EMPTY_CART', message: 'لا يمكن إتمام الطلب بدون وجود منتجات في السلة.' },
        { status: 400 }
      );
    }

    // Validate each line item structure
    for (const item of items) {
      if (!item.productId || typeof item.productId !== 'string') {
        return NextResponse.json(
          { error: 'INVALID_ITEM', message: 'بيانات المنتج غير صحيحة.' },
          { status: 400 }
        );
      }
      if (!item.variantKey || typeof item.variantKey !== 'string') {
        return NextResponse.json(
          { error: 'INVALID_VARIANT', message: 'يرجى تحديد وزن المنتج.' },
          { status: 400 }
        );
      }
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty <= 0 || qty > 99) {
        return NextResponse.json(
          { error: 'INVALID_QUANTITY', message: 'الكمية المطلوبة غير صحيحة.' },
          { status: 400 }
        );
      }
    }

    // 3. Check Supabase Environment Readiness
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error: 'DATABASE_NOT_CONFIGURED',
          message: 'قاعدة البيانات غير متصلة حالياً. يرجى ضبط مفاتيح Supabase في ملف .env.local.',
        },
        { status: 503 }
      );
    }

    // 4. Generate High-Entropy Tracking Token and its SHA-256 Hash
    const trackingToken = generateTrackingToken();
    const trackingTokenHash = hashTrackingToken(trackingToken);

    // 5. Invoke create_order_v1 RPC via Privileged Service-Role Client
    const adminClient = getAdminClient();
    const rpcPayload = {
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryNotes,
      couponCode: couponCode || undefined,
      items: (items as RequestItem[]).map((it) => ({
        productId: it.productId,
        variantId: typeof it.variantId === 'string' ? it.variantId.trim() : undefined,
        variantKey: it.variantKey,
        grindPreference: typeof it.grindPreference === 'string' ? it.grindPreference.trim() : undefined,
        temperature: typeof it.temperature === 'string' ? it.temperature.trim() : undefined,
        addonIds: Array.isArray(it.addonIds) ? it.addonIds.filter((a): a is string => typeof a === 'string') : [],
        quantity: it.quantity,
      })),
    };

    const { data, error } = await adminClient.rpc('create_order_v1', {
      p_payload: rpcPayload,
      p_tracking_token_hash: trackingTokenHash,
    });

    if (error) {
      console.error('create_order_v1 RPC error:', error.code, error.message);
      const rawMsg = String(error.message || '');
      const couponMatch = rawMsg.match(/COUPON_REJECTED:([a-z_]+)/);
      if (couponMatch) {
        const couponReason = couponMatch[1];
        const reasonMessages: Record<string, string> = {
          not_found: 'كود الكوبون غير صالح. يرجى مراجعة السعر قبل إتمام الطلب.',
          wrong_customer: 'هذا الكوبون غير مرتبط برقم الموبايل المدخل.',
          already_redeemed: 'تم استخدام هذا الكوبون من قبل ولا يمكن تطبيقه مجدداً.',
          already_reserved: 'هذا الكوبون محجوز حالياً لطلب آخر قيد التنفيذ.',
          revoked: 'هذا الكوبون لم يعد متاحاً للاستخدام.',
          expired: 'انتهت صلاحية هذا الكوبون.',
        };
        return NextResponse.json(
          {
            error: 'COUPON_REJECTED',
            couponReason,
            message:
              reasonMessages[couponReason] ||
              'لم يعد الكوبون صالحاً للتطبيق. يرجى مراجعة الإجمالي قبل المتابعة.',
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          error: 'ORDER_CREATION_FAILED',
          message: 'تعذّر حفظ الطلب حالياً. يرجى مراجعة البيانات والمحاولة مرة أخرى أو الإرسال عبر واتساب مباشرة.',
        },
        { status: 400 }
      );
    }

    const orderRes = data as unknown as OrderCreationResult;

    // 5b. Attach verifiable campaign/notification attribution if customer clicked a push notification
    try {
      const cookieStore = await cookies();
      const rawAttr = cookieStore.get(ATTRIBUTION_COOKIE_NAME)?.value;
      const attr = verifyAttributionToken(rawAttr);
      if (attr && orderRes?.orderId) {
        await adminClient
          .from('orders')
          .update({
            attributed_campaign_id: attr.campaignId,
            attributed_notification_id: attr.notificationId,
            attributed_delivery_id: attr.deliveryId,
            attributed_at: new Date().toISOString(),
          })
          .eq('id', orderRes.orderId)
          .is('attributed_delivery_id', null);
      }
    } catch {
      // Attribution is best-effort and must never fail a confirmed order
    }

    // 6. Return successful response with raw trackingToken
    return NextResponse.json({
      success: true,
      order: {
        orderId: orderRes.orderId,
        orderNumber: orderRes.orderNumber,
        status: orderRes.status,
        subtotal: orderRes.subtotal,
        discountTotal: orderRes.discountTotal ?? 0,
        couponApplied: Boolean(orderRes.couponApplied),
        couponCode: orderRes.couponCode ?? null,
        couponDiscountTotal: orderRes.couponDiscountTotal ?? 0,
        couponReason: orderRes.couponReason ?? null,
        deliveryFee: orderRes.deliveryFee,
        total: orderRes.total,
        trackingToken,
        createdAt: orderRes.createdAt,
      },
    });
  } catch (err: unknown) {
    console.error('Unhandled order submission error:', err);
    const message = err instanceof Error ? err.message : 'حدث خطأ غير متوقع في الخادم.';
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message },
      { status: 500 }
    );
  }
}

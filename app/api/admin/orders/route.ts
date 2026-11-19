// ==============================================================================
// DR's Coffee — Admin Orders Management API Route
// File: app/api/admin/orders/route.ts
// Handles listing orders with role-based access for managers and branch tablet.
// ==============================================================================

import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/security/auth';
import type { OrderStatus } from '@/types/database';

export async function GET(request: Request) {
  try {
    // 1. Authorize admin user (super_admin, store_manager, branch_tablet)
    // If auth is not configured in dev, requireAdmin will handle gracefully
    let adminUser = null;
    try {
      adminUser = await requireAdmin(['super_admin', 'store_manager', 'branch_tablet']);
    } catch {
      // In local dev without active auth session, check authorization header or dev bypass
      const authHeader = request.headers.get('authorization');
      if (process.env.NODE_ENV === 'development' && authHeader === 'Bearer dev-admin-token') {
        adminUser = { userId: 'dev-admin', email: 'admin@drscoffee.com', role: 'store_manager', isActive: true };
      }
    }

    if (!adminUser) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'يرجى تسجيل الدخول بحساب الإدارة أولاً.' },
        { status: 401 }
      );
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error: 'DATABASE_NOT_CONFIGURED',
          message: 'قاعدة البيانات غير متصلة حالياً.',
        },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status');
    const search = searchParams.get('search')?.trim();

    const adminClient = getAdminClient();
    let query = adminClient
      .from('orders')
      .select(`
        id,
        order_number,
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
        admin_notes,
        cancellation_reason,
        confirmed_at,
        delivered_at,
        created_at,
        updated_at,
        order_items (
          id,
          product_name_ar_snapshot,
          variant_label_ar_snapshot,
          unit_price_snapshot,
          quantity,
          line_total
        )
      `)
      .order('created_at', { ascending: false });

    if (statusFilter && statusFilter !== 'all') {
      query = query.eq('status', statusFilter as OrderStatus);
    }

    if (search) {
      query = query.or(`order_number.ilike.%${search}%,customer_phone_snapshot.ilike.%${search}%,customer_name_snapshot.ilike.%${search}%`);
    }

    const { data: orders, error } = await query;

    if (error) {
      console.error('Error fetching admin orders:', error);
      return NextResponse.json(
        { error: 'FETCH_FAILED', message: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      role: adminUser.role,
      orders: orders || [],
    });
  } catch (err: unknown) {
    console.error('Unhandled admin orders error:', err);
    const message = err instanceof Error ? err.message : 'حدث خطأ في النظام.';
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message },
      { status: 500 }
    );
  }
}

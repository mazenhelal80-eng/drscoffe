// ==============================================================================
// DR's Coffee — Current Admin Identity & Role Verification API
// File: app/api/admin/me/route.ts
// Verifies active admin role server-side via cookies.
// ==============================================================================

import { NextResponse } from 'next/server';
import { getCurrentAdmin } from '@/lib/security/auth';

export async function GET() {
  try {
    const adminUser = await getCurrentAdmin();
    if (!adminUser) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'غير مصرح بالدخول.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      admin: {
        userId: adminUser.userId,
        email: adminUser.email,
        role: adminUser.role,
        isActive: adminUser.isActive,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'حدث خطأ في النظام.';
    return NextResponse.json({ error: 'INTERNAL_ERROR', message }, { status: 500 });
  }
}

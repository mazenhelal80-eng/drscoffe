// ==============================================================================
// DR's Coffee — Public Contact & Wholesale Inquiry API Route
// File: app/api/contact/route.ts
// Handles contact messages and B2B wholesale inquiries securely.
// ==============================================================================

import { NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

export async function POST(request: Request) {
  try {
    // 1. Rate Limiting: 10 inquiries per hour per IP
    const clientIp = getClientIp(request.headers);
    const rateLimit = checkRateLimit(`contact:${clientIp}`, {
      limit: 10,
      windowSeconds: 3600,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'تم تجاوز عدد الرسائل المسموح به. يرجى المحاولة لاحقاً أو التواصل عبر واتساب مباشرة.',
          resetSeconds: rateLimit.resetSeconds,
        },
        { status: 429 }
      );
    }

    // 2. Parse & Validate Payload
    const body = await request.json();
    const { name, phone, messageType = 'inquiry', message, businessName } = body;

    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';
    const trimmedBusiness = typeof businessName === 'string' ? businessName.trim() : '';

    if (!trimmedName || trimmedName.length < 2) {
      return NextResponse.json(
        { error: 'INVALID_NAME', message: 'يرجى إدخال اسم صحيح لا يقل عن حرفين.' },
        { status: 400 }
      );
    }

    // Simple phone check: at least 10 digits
    const digitsOnly = trimmedPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      return NextResponse.json(
        { error: 'INVALID_PHONE', message: 'يرجى إدخال رقم هاتف صحيح مكوّن من 10 إلى 11 رقماً على الأقل.' },
        { status: 400 }
      );
    }

    const validTypes = ['inquiry', 'wholesale', 'complaint'] as const;
    const finalType = validTypes.includes(messageType) ? messageType : 'inquiry';

    if (!trimmedMessage || trimmedMessage.length < 5) {
      return NextResponse.json(
        { error: 'INVALID_MESSAGE', message: 'يرجى إدخال تفاصيل الرسالة أو الاستفسار (5 أحرف على الأقل).' },
        { status: 400 }
      );
    }

    // 3. Construct Full Message Body
    const fullBody = trimmedBusiness
      ? `[النشاط / الكافيه: ${trimmedBusiness}]\n${trimmedMessage}`
      : trimmedMessage;

    // 4. Save into Supabase contact_messages via Admin Client
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error: 'DATABASE_NOT_CONFIGURED',
          message: 'قاعدة البيانات غير متصلة حالياً. يمكنك التواصل معنا مباشرة عبر واتساب: 01038314642.',
        },
        { status: 503 }
      );
    }

    const adminClient = getAdminClient();
    const { data: inserted, error: insertError } = await adminClient
      .from('contact_messages')
      .insert({
        sender_name: trimmedName,
        sender_phone: trimmedPhone,
        message_type: finalType,
        message_body: fullBody,
        status: 'new',
      })
      .select('id, created_at')
      .single();

    if (insertError) {
      console.error('Contact message insert error:', insertError);
      return NextResponse.json(
        {
          error: 'INSERT_FAILED',
          message: 'حدث خطأ أثناء حفظ رسالتك. يرجى المحاولة مرة أخرى أو مراسلتنا على واتساب.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'تم استلام رسالتك بنجاح، وسيتواصل معك فريق DR\'s Coffee في أقرب وقت.',
        messageId: inserted.id,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error('Unhandled contact API error:', err);
    return NextResponse.json(
      {
        error: 'SERVER_ERROR',
        message: 'حدث خطأ غير متوقع. يرجى التواصل معنا عبر واتساب: 01038314642.',
      },
      { status: 500 }
    );
  }
}

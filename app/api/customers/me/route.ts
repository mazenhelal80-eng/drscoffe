// ==============================================================================
// DR's Coffee — Recognized Customer Profile API (Server-Verified Cookie)
// File: app/api/customers/me/route.ts
// Never exposes raw customer ID, unmasked phone, or full address.
// ==============================================================================

import { NextResponse } from "next/server";
import { getRecognizedCustomer } from "@/lib/security/customer-identity";
import { getFirstName, maskPhone } from "@/lib/validation/customer";

export async function GET() {
  try {
    const customer = await getRecognizedCustomer();
    if (!customer) {
      return NextResponse.json(
        {
          recognized: false,
          customer: null,
          coupon: null,
        },
        {
          headers: { "Cache-Control": "no-store, private" },
        }
      );
    }

    return NextResponse.json(
      {
        recognized: true,
        customer: {
          firstName: getFirstName(customer.fullName),
          maskedPhone: maskPhone(customer.phone),
          registeredAt: customer.registeredAt,
        },
        coupon: customer.welcomeCoupon,
      },
      {
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  } catch {
    return NextResponse.json(
      {
        recognized: false,
        customer: null,
        coupon: null,
      },
      {
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  }
}

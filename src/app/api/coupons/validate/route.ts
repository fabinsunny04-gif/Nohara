import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { listActivePublicCoupons, validateCouponServer } from "@/lib/coupons";

export async function GET() {
  try {
    const adminDb = createAdminClient();
    const coupons = await listActivePublicCoupons(adminDb);
    return NextResponse.json({ coupons });
  } catch (err) {
    return NextResponse.json(
      {
        coupons: [],
        error: err instanceof Error ? err.message : "Failed to load coupons",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code?: string;
      subtotalInr?: number;
    };
    const code = typeof body.code === "string" ? body.code : "";
    const subtotalInr = Math.max(0, Number(body.subtotalInr ?? 0));

    const adminDb = createAdminClient();
    const result = await validateCouponServer(adminDb, code, subtotalInr);

    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      {
        valid: false,
        code: "",
        discountInr: 0,
        message: err instanceof Error ? err.message : "Coupon check failed",
      },
      { status: 500 }
    );
  }
}

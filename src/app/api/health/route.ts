import { NextResponse } from "next/server";
import { readData, storageInfo } from "@/lib/store";
import { errorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const config = storageInfo();

  try {
    const data = await readData();
    return NextResponse.json({ ok: true, ...config, bookingCount: data.bookings.length });
  } catch (error) {
    return NextResponse.json(
      { ok: false, ...config, error: errorMessage(error) },
      { status: 500 },
    );
  }
}

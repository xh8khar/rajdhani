import { NextResponse } from "next/server";
import { readData, storageMode } from "@/lib/store";
import { errorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const config = {
    storage: storageMode(),
    hasToken: Boolean(process.env.GITHUB_TOKEN),
    hasRepo: Boolean(process.env.GITHUB_REPO),
    repo: process.env.GITHUB_REPO ?? null,
    branch: process.env.GITHUB_BRANCH || "main",
    dataPath: process.env.DATA_PATH || "data/bookings.json",
    onVercel: Boolean(process.env.VERCEL),
  };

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

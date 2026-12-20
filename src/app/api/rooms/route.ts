import { NextResponse } from "next/server";
import { buildRooms } from "@/lib/rooms";
import { readData } from "@/lib/store";
import { errorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const data = await readData();
    return NextResponse.json({ rooms: buildRooms(data.bookings) });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
  }
}

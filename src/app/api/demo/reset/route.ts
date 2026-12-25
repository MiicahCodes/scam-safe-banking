import { NextResponse } from "next/server";

// Stub: replaced by the real route in the code step (SS-T8.4).
export async function POST() {
  return NextResponse.json({ error: { code: "not-implemented", message: "Not implemented." } }, { status: 501 });
}

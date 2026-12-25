import { NextResponse } from "next/server";

// Stub: replaced by the real route in the code step (SS-T8.4).
export async function POST(request: Request) {
  void request;
  return NextResponse.json({ error: { code: "not-implemented", message: "Not implemented." } }, { status: 501 });
}

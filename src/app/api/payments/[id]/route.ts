import { NextResponse } from "next/server";

// Stub until task 17.2.
export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  void request;
  void ctx;
  return NextResponse.json({ error: { code: "not-implemented", message: "Not implemented." } }, { status: 501 });
}

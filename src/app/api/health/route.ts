import { NextResponse } from "next/server";
import { checkHealth } from "@/server/health";

export async function GET() {
  const data = await checkHealth();
  const statusCode = data.status === "ok" ? 200 : 503;
  return NextResponse.json(data, { status: statusCode });
}

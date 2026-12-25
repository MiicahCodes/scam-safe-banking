import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { env } from "@/server/env";
import { errorResponse, withErrorHandling } from "@/server/http";
import { resetDemoData } from "@/server/seed";

// Demo only: a real bank would never expose this.
export async function POST() {
  return withErrorHandling(async () => {
    // Checked first so a refused request never touches data.
    if (!env.DEMO_MODE) return errorResponse(403, "demo-mode-off", "Reset isn't available here.");
    await resetDemoData(prisma);
    return NextResponse.json({ reset: true });
  });
}

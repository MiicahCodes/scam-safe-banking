import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { withErrorHandling } from "@/server/http";
import { resetDemoData } from "@/server/seed";

// Demo only: a real bank would never expose this.
export async function POST() {
  return withErrorHandling(async () => {
    await resetDemoData(prisma);
    return NextResponse.json({ reset: true });
  });
}

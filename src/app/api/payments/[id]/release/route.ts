import { NextResponse } from "next/server";
import { serviceErrorResponse, withErrorHandling } from "@/server/http";
import { releasePayment } from "@/server/payments";
import { paymentIdSchema } from "@/server/schemas";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  void request;
  return withErrorHandling(async () => {
    const { id } = paymentIdSchema.parse(await ctx.params);
    const result = await releasePayment(id);
    return result.ok ? NextResponse.json(result.value) : serviceErrorResponse(result.error);
  });
}

import { NextResponse } from "next/server";
import { serviceErrorResponse, withErrorHandling } from "@/server/http";
import { getPayment } from "@/server/payments";
import { paymentIdSchema } from "@/server/schemas";

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  void request;
  return withErrorHandling(async () => {
    const { id } = paymentIdSchema.parse(await ctx.params);
    const result = await getPayment(id);
    return result.ok ? NextResponse.json(result.value) : serviceErrorResponse(result.error);
  });
}

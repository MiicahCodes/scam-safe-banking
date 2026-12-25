import { NextResponse } from "next/server";
import { readJson, serviceErrorResponse, withErrorHandling } from "@/server/http";
import { createPayment } from "@/server/payments";
import { createPaymentSchema } from "@/server/schemas";

export async function POST(request: Request) {
  return withErrorHandling(async () => {
    const input = createPaymentSchema.parse(await readJson(request));
    const result = await createPayment(input);
    return result.ok ? NextResponse.json(result.value, { status: 201 }) : serviceErrorResponse(result.error);
  });
}

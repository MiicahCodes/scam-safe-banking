import { NextResponse } from "next/server";
import { readJson, serviceErrorResponse, withErrorHandling } from "@/server/http";
import { submitAnswers } from "@/server/payments";
import { answersSchema, paymentIdSchema } from "@/server/schemas";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return withErrorHandling(async () => {
    const { id } = paymentIdSchema.parse(await ctx.params);
    const body = answersSchema.parse(await readJson(request));
    const result = await submitAnswers(id, body.answers, body.messageCheckId ?? null);
    return result.ok ? NextResponse.json(result.value) : serviceErrorResponse(result.error);
  });
}

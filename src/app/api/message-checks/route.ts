import { NextResponse } from "next/server";
import { readJson, withErrorHandling } from "@/server/http";
import { checkMessage } from "@/server/messageCheck";
import { checkMessageSchema } from "@/server/schemas";

export async function POST(request: Request) {
  return withErrorHandling(async () => {
    const input = checkMessageSchema.parse(await readJson(request));
    const check = await checkMessage(input);
    return NextResponse.json({ check });
  });
}

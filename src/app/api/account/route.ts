import { NextResponse } from "next/server";
import { getAccountSummary } from "@/server/account";
import { withErrorHandling } from "@/server/http";

// No route segment config: with cacheComponents on, GET handlers are dynamic unless opted in to caching.
export async function GET() {
  return withErrorHandling(async () => NextResponse.json(await getAccountSummary()));
}

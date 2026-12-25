import { errorResponse } from "@/server/http";
// STUB (task 8.1): task 8.3 validates the body, calls checkMessage, and returns the check.
export async function POST(request: Request) {
  void request;
  return errorResponse(501, "not-implemented", "Not implemented yet.");
}

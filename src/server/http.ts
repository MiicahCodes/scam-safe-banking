import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import type { ErrorResponse } from "@/types/api";
import type { ServiceError } from "./payments";
import { MESSAGES } from "./schemas";

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

const SERVICE_ERRORS: Record<ServiceError, { status: number; message: string }> = {
  "unknown-payee": { status: 400, message: MESSAGES.unknownPayee },
  "invalid-amount": { status: 400, message: MESSAGES.invalidAmount },
  "invalid-answers": { status: 400, message: MESSAGES.invalidAnswers },
  "unknown-check": { status: 400, message: "We couldn't find that message check. Please check the message again." },
  "not-found": { status: 404, message: "We couldn't find that payment." },
  "wrong-status": { status: 409, message: "This payment has already been dealt with." },
  "insufficient-funds": { status: 409, message: "You don't have enough in your account for this payment." },
};

/** Thrown by readJson and validators so withErrorHandling can answer 400 without logging. */
export class RequestError extends Error {
  constructor(readonly code: string, readonly status: number, readonly userMessage: string) {
    super(code);
  }
}

export function errorResponse(status: number, code: string, message: string): NextResponse<ErrorResponse> {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function serviceErrorResponse(error: ServiceError): NextResponse<ErrorResponse> {
  const { status, message } = SERVICE_ERRORS[error];
  return errorResponse(status, error, message);
}

const CODE_BY_MESSAGE: Record<string, string> = {
  [MESSAGES.invalidAmount]: "invalid-amount",
  [MESSAGES.invalidAnswers]: "invalid-answers",
  [MESSAGES.emptyMessage]: "empty-message",
};
const KNOWN_MESSAGES: string[] = Object.values(MESSAGES);

/** Only our own plain-language messages reach the browser, never Zod's wording. */
export function zodErrorResponse(error: ZodError): NextResponse<ErrorResponse> {
  const first = error.issues[0]?.message;
  const message = first !== undefined && KNOWN_MESSAGES.includes(first) ? first : MESSAGES.invalidRequest;
  return errorResponse(400, CODE_BY_MESSAGE[message] ?? "invalid-request", message);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new RequestError("invalid-request", 400, MESSAGES.invalidRequest);
  }
}

export async function withErrorHandling(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof RequestError) return errorResponse(error.status, error.code, error.userMessage);
    if (isZodError(error)) return zodErrorResponse(error);
    logUnexpectedError(error);
    return errorResponse(500, "server-error", GENERIC_MESSAGE);
  }
}

/** Logs only the name and code: messages, stacks and Prisma meta can carry message text or numbers. */
function logUnexpectedError(error: unknown): void {
  const name = error instanceof Error && error.name ? error.name : "UnknownError";
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  if (typeof code === "string" || typeof code === "number") {
    console.error("Unexpected error", name, code);
  } else {
    console.error("Unexpected error", name);
  }
}

function isZodError(error: unknown): error is ZodError {
  return typeof error === "object" && error !== null && "issues" in error && Array.isArray((error as ZodError).issues);
}

export const EXTERNAL_CALL_TIMEOUT_MS = 3000;

/** Aborts after `ms` so a stalled service cannot hold the request open. */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  ms: number = EXTERNAL_CALL_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Raced explicitly so the call also ends when fetch ignores the abort signal.
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new DOMException("The call timed out", "TimeoutError"));
    }, ms);
  });
  try {
    return await Promise.race([fetch(url, { ...init, signal: controller.signal }), timedOut]);
  } finally {
    clearTimeout(timer);
  }
}

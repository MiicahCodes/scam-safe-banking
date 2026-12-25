import type { AccountSummary, CreatePaymentBody, PaymentView } from "@/types/api";
import type { MessageCheckResult } from "@/types/messageCheck";
import type { Answers, PauseReason } from "@/types/payment";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

const UNREACHABLE_MESSAGE = "We couldn't reach Harborlight. Please try again.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function errorMessageOf(body: unknown): string | null {
  if (!isRecord(body) || !isRecord(body.error)) return null;
  return typeof body.error.message === "string" ? body.error.message : null;
}

// Never throws: callers get a message they can show Margaret as-is.
async function request<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, init);
    const body: unknown = await response.json();
    if (response.ok) return { ok: true, data: body as T };
    return { ok: false, message: errorMessageOf(body) ?? UNREACHABLE_MESSAGE };
  } catch {
    return { ok: false, message: UNREACHABLE_MESSAGE };
  }
}

function post<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  if (body === undefined) return request<T>(url, { method: "POST" });
  return request<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getAccount(): Promise<ApiResult<AccountSummary>> {
  return request<AccountSummary>("/api/account");
}

export function createPayment(
  body: CreatePaymentBody,
): Promise<ApiResult<{ payment: PaymentView; pauseReasons: PauseReason[] }>> {
  return post("/api/payments", body);
}

export function submitAnswers(
  id: string,
  answers: Answers,
  messageCheckId: string | null,
): Promise<ApiResult<{ payment: PaymentView }>> {
  return post(`/api/payments/${encodeURIComponent(id)}/answers`, { answers, messageCheckId });
}

export function getPayment(id: string): Promise<ApiResult<{ payment: PaymentView }>> {
  return request(`/api/payments/${encodeURIComponent(id)}`);
}
export function releasePayment(id: string): Promise<ApiResult<{ payment: PaymentView }>> {
  return post(`/api/payments/${encodeURIComponent(id)}/release`);
}

export function cancelPayment(id: string): Promise<ApiResult<{ payment: PaymentView }>> {
  return post(`/api/payments/${encodeURIComponent(id)}/cancel`);
}

// Stub until CM-T10.2.
export function checkMessage(
  code: string,
  message: string,
): Promise<ApiResult<{ check: MessageCheckResult }>> {
  void code;
  void message;
  return Promise.resolve({ ok: false, message: "not implemented" });
}
export function resetDemo(): Promise<ApiResult<{ reset: true }>> {
  return post("/api/demo/reset");
}

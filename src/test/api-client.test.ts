import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cancelPayment,
  createPayment,
  getAccount,
  getPayment,
  releasePayment,
  resetDemo,
  submitAnswers,
} from "@/lib/api";
import type { AccountSummary, PaymentView } from "@/types/api";

const UNREACHABLE = "We couldn't reach Harborlight. Please try again.";

const PAYMENT: PaymentView = {
  id: "p1",
  payee: "Sam",
  amountCents: 60000,
  memo: "",
  isNewPayee: true,
  status: "held",
  holdReason: "questions",
  messageCheck: null,
};

const SUMMARY: AccountSummary = { ownerName: "Margaret Chen", balanceCents: 1245000, payees: [], recentPayments: [], demoMode: true };

const CHECK_ID = "check-1";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function lastCall(): { url: string; init: RequestInit | undefined } {
  const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
  return { url: String(url), init };
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("SS-10.1: getAccount calls GET /api/account and returns the summary", async () => {
    fetchMock.mockResolvedValue(jsonResponse(SUMMARY));
    const result = await getAccount();
    const { url, init } = lastCall();
    expect(url).toBe("/api/account");
    expect(init?.method ?? "GET").toBe("GET");
    expect(result).toEqual({ ok: true, data: SUMMARY });
  });

  it("SS-10.1: createPayment posts the JSON body to /api/payments and returns the data", async () => {
    const data = { payment: PAYMENT, pauseReasons: [] };
    fetchMock.mockResolvedValue(jsonResponse(data, 201));
    const body = { newPayeeName: "Sam", amountCents: 60000, memo: "rent" };
    const result = await createPayment(body);
    const { url, init } = lastCall();
    expect(url).toBe("/api/payments");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual(body);
    expect(result).toEqual({ ok: true, data });
  });

  it("CM-10.1: submitAnswers posts answers and messageCheckId to the answers URL", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ payment: PAYMENT }));
    const answers = { "contacted-first": "yes" as const };
    const result = await submitAnswers("p1", answers, CHECK_ID);
    const { url, init } = lastCall();
    expect(url).toBe("/api/payments/p1/answers");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ answers, messageCheckId: CHECK_ID });
    expect(result).toEqual({ ok: true, data: { payment: PAYMENT } });
  });

  it("CM-10.1: submitAnswers posts a null messageCheckId when no message was checked", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ payment: PAYMENT }));
    const answers = { "contacted-first": "no" as const };
    await submitAnswers("p1", answers, null);
    expect(JSON.parse(String(lastCall().init?.body))).toEqual({ answers, messageCheckId: null });
  });

  it("SS-14.1: getPayment gets the payment URL and returns the data", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ payment: PAYMENT }));
    const result = await getPayment("p1");
    const { url, init } = lastCall();
    expect(url).toBe("/api/payments/p1");
    expect(init?.method ?? "GET").toBe("GET");
    expect(result).toEqual({ ok: true, data: { payment: PAYMENT } });
  });

  it("SS-14.2: getPayment returns the error message for an unknown payment", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: { code: "not-found", message: "We couldn't find that payment." } }, 404),
    );
    const result = await getPayment("p1");
    expect(result).toEqual({ ok: false, message: "We couldn't find that payment." });
  });

  it("SS-10.1: releasePayment posts to the release URL and returns the data", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ payment: PAYMENT }));
    const result = await releasePayment("p1");
    const { url, init } = lastCall();
    expect(url).toBe("/api/payments/p1/release");
    expect(init?.method).toBe("POST");
    expect(result).toEqual({ ok: true, data: { payment: PAYMENT } });
  });

  it("SS-10.1: cancelPayment posts to the cancel URL and returns the data", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ payment: PAYMENT }));
    const result = await cancelPayment("p1");
    const { url, init } = lastCall();
    expect(url).toBe("/api/payments/p1/cancel");
    expect(init?.method).toBe("POST");
    expect(result).toEqual({ ok: true, data: { payment: PAYMENT } });
  });

  it("SS-10.1: resetDemo posts to /api/demo/reset and returns the data", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ reset: true }));
    const result = await resetDemo();
    const { url, init } = lastCall();
    expect(url).toBe("/api/demo/reset");
    expect(init?.method).toBe("POST");
    expect(result).toEqual({ ok: true, data: { reset: true } });
  });

  it("SS-10.1: an error body returns the server's message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { error: { code: "wrong-status", message: "This payment has already been dealt with." } },
        409,
      ),
    );
    const result = await releasePayment("p1");
    expect(result).toEqual({ ok: false, message: "This payment has already been dealt with." });
  });

  it("SS-10.2: a rejected fetch returns the could-not-reach message", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const result = await getAccount();
    expect(result).toEqual({ ok: false, message: UNREACHABLE });
  });

  it("SS-10.2: a non-JSON body returns the could-not-reach message", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 }));
    const result = await cancelPayment("p1");
    expect(result).toEqual({ ok: false, message: UNREACHABLE });
  });
});

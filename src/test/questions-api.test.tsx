import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerQuestion as answer } from "./answerQuestion";
import { failed, ok, paymentView, UNREACHABLE } from "./apiFixtures";
import QuestionsPage from "../app/questions/page";
import { QUESTIONS } from "../lib/questions";
import * as api from "../lib/api";
import type { MessageCheckResult } from "../types/messageCheck";

// SS-10.4, SS-10.7, SS-13.2: the Scam questions screen sends its answers to the API.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api");

const user = userEvent.setup();
const SUSPICIOUS: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
const ALL_NO = Object.fromEntries(QUESTIONS.map((q) => [q.id, "no"]));

async function answerAllNo() {
  for (let i = 0; i < QUESTIONS.length; i++) await answer(i, "No");
}
const cont = () => user.click(screen.getByRole("button", { name: "Continue" }));

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.submitAnswers).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
});

describe("Scam questions screen — submitAnswers", () => {
  it("CM-11.8: sends the payment id, the answers, and a null check id when none was made", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerAllNo();
    await cont();
    await waitFor(() => expect(api.submitAnswers).toHaveBeenCalledWith("pay-1", ALL_NO, null));
  });

  it("CM-11.8: sends the id of the stored message check result", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT, { messageCheckResult: SUSPICIOUS });
    await answerAllNo();
    await cont();
    await waitFor(() => expect(api.submitAnswers).toHaveBeenCalledWith("pay-1", ALL_NO, "check-1"));
  });

  it("SS-10.4: a sent payment goes to /sent", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerAllNo();
    await cont();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("SS-10.4: a held payment goes to /held even when every answer is No", async () => {
    // The server decides: a suspicious message holds the payment whatever the answers were.
    vi.mocked(api.submitAnswers).mockResolvedValue(
      ok({ payment: paymentView({ status: "held", holdReason: "suspicious-message" }) }),
    );
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT, { messageCheckResult: SUSPICIOUS });
    await answerAllNo();
    await cont();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/held"));
  });

  it("SS-10.4: an unanswered question does not call the API", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(1, "No");
    await cont();
    expect(screen.getByText("Please answer each question.")).toBeInTheDocument();
    expect(api.submitAnswers).not.toHaveBeenCalled();
  });
});

describe("Scam questions screen — when the API call fails", () => {
  it("SS-10.7: shows the message, does not navigate, and keeps the answers", async () => {
    vi.mocked(api.submitAnswers).mockResolvedValue(failed(UNREACHABLE));
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerAllNo();
    await cont();
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    const groups = screen.getAllByRole("radiogroup");
    for (const group of groups) {
      expect(within(group).getByRole("radio", { name: "No" })).toBeChecked();
    }
  });
});

describe("Scam questions screen — changing the first answer", () => {
  it("SS-13.2: changing Yes to No hides the check result and sends no message check", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT, { messageCheckResult: SUSPICIOUS });
    await answer(0, "Yes");
    expect(await screen.findByText("We have no record of this message.")).toBeInTheDocument();
    await answer(0, "No");
    expect(screen.queryByText("We have no record of this message.")).not.toBeInTheDocument();
    for (let i = 1; i < QUESTIONS.length; i++) await answer(i, "No");
    await cont();
    await waitFor(() => expect(api.submitAnswers).toHaveBeenCalledWith("pay-1", ALL_NO, null));
  });
});

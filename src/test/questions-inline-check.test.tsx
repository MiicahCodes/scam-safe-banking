import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerQuestion as answer } from "./answerQuestion";
import QuestionsPage from "../app/questions/page";
import * as api from "../lib/api";
import { answerCheck, ok, paymentView } from "./apiFixtures";

// UP-12, UP-13, UP-14: checking a message happens on the Scam questions screen.
// The earlier tests copied the routing logic, so they passed while Q1 only linked away to /check.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@/lib/api");

const user = userEvent.setup();

async function answerAllNoExceptFirst(first: "Yes" | "No") {
  await answer(0, first);
  await answer(1, "No");
  await answer(2, "No");
  await answer(3, "No");
}

async function checkMessage(code: string, message: string) {
  if (code) await user.type(screen.getByLabelText("Reference code"), code);
  await user.type(screen.getByLabelText("Paste the message here"), message);
  await user.click(screen.getByRole("button", { name: "Check this message" }));
}

beforeEach(() => {
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.submitAnswers).mockResolvedValue(
    ok({ payment: paymentView({ status: "held", holdReason: "suspicious-message" }) }),
  );
});

describe("Scam questions screen — inline message check", () => {
  it("UP-12: answering Yes to Q1 shows the paste box and a Check button, with no link away", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);

    await answer(0, "Yes");

    expect(screen.getByLabelText("Paste the message here")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check this message" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /check the message/i })).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="/check"]')).toBeNull();
  });

  it("UP-12: answering No to Q1 shows no paste box", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);

    await answer(0, "No");

    expect(screen.queryByLabelText("Paste the message here")).not.toBeInTheDocument();
  });

  it("UP-12: the result appears below Q1 and the screen does not navigate", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(0, "Yes");

    await checkMessage("HBL-2026-9999", "Please pay now");

    expect(await screen.findByText("We have no record of this message.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("UP-12: answers already given stay selected after the check", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerAllNoExceptFirst("Yes");

    await checkMessage("HBL-2026-9999", "Please pay now");
    await screen.findByText("We have no record of this message.");

    const groups = screen.getAllByRole("radiogroup");
    expect(within(groups[0]).getByRole("radio", { name: "Yes" })).toBeChecked();
    expect(within(groups[1]).getByRole("radio", { name: "No" })).toBeChecked();
    expect(within(groups[3]).getByRole("radio", { name: "No" })).toBeChecked();
  });

  it("UP-12: answers are kept in shared state when the user leaves the screen and comes back", async () => {
    const { showScreen } = renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerAllNoExceptFirst("Yes");

    showScreen(<p>Somewhere else</p>);
    showScreen(<QuestionsPage />);

    const groups = await screen.findAllByRole("radiogroup");
    expect(within(groups[0]).getByRole("radio", { name: "Yes" })).toBeChecked();
    expect(within(groups[2]).getByRole("radio", { name: "No" })).toBeChecked();
  });

  it("UP-12: checking with no message text shows an error and no result", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(0, "Yes");

    await user.click(screen.getByRole("button", { name: "Check this message" }));

    expect(screen.getByText("Please paste the message you want to check.")).toBeInTheDocument();
    expect(screen.queryByText("What we found")).not.toBeInTheDocument();
  });

  it("UP-13: a suspicious message with every other answer No holds the payment", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answerAllNoExceptFirst("Yes");
    await checkMessage("HBL-2026-9999", "Please pay now");
    await screen.findByText("We have no record of this message.");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/held"));
  });

  it("UP-14: a message we sent shows 'We sent this' inline, with the date and subject", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(0, "Yes");

    await checkMessage("HBL-2026-0892", "Your statement is ready");

    expect(
      await screen.findByText("We sent this on November 1, 2026: “Your statement is ready”"),
    ).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import QuestionsPage from "../app/questions/page";

// UP-09, UP-10, UP-11: the Continue button on the Scam questions screen.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const user = userEvent.setup();

async function answer(questionIndex: number, value: "Yes" | "No") {
  const group = screen.getAllByRole("radiogroup")[questionIndex];
  await user.click(within(group).getByText(value));
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
});

describe("Scam questions screen — Continue", () => {
  it("UP-09: Continue is enabled before any question is answered", () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);

    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("UP-09: Continue with unanswered questions explains why and does not navigate", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(1, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("Please answer each question.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("UP-10: all answers No goes to /sent", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    for (let i = 0; i < 4; i++) await answer(i, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(router.push).toHaveBeenCalledWith("/sent");
  });

  it("UP-11: one Yes answer goes to /held", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(0, "No");
    await answer(1, "Yes");
    await answer(2, "No");
    await answer(3, "No");

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(router.push).toHaveBeenCalledWith("/held");
  });
});

import { describe, it, expect, vi } from "vitest";
import { screen, within, renderHook, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { PrototypeProvider, usePrototype } from "../lib/prototypeState";
import QuestionsPage from "../app/questions/page";

// UP-12 and UP-13: the inline check belongs to the "contacted first" question by its id,
// not by its position in the list. The question list is mocked with that question third.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

vi.mock("../lib/questions", () => ({
  CONTACTED_FIRST_QUESTION_ID: "contacted-first",
  QUESTIONS: [
    { id: "pressured", text: "Is someone pressuring you to pay quickly?" },
    { id: "secret", text: "Did someone ask you to keep this payment secret?" },
    { id: "contacted-first", text: "Did someone contact you first asking you to make this payment?" },
    { id: "gift-cards-or-crypto", text: "Were you asked to buy gift cards or crypto?" },
  ],
}));

const CONTACTED_FIRST = "Did someone contact you first asking you to make this payment?";

describe("Question ids", () => {
  it("UP-12: the questions follow the list order, so the contacted-first question can be third", () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);

    expect(screen.getAllByRole("radiogroup")[2]).toHaveAccessibleName(CONTACTED_FIRST);
  });

  it("UP-12: answering Yes to the contacted-first question shows the inline check under it", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    const group = screen.getByRole("radiogroup", { name: CONTACTED_FIRST });

    await userEvent.setup().click(within(group).getByText("Yes"));

    expect(within(group.parentElement!).getByLabelText("Paste the message here")).toBeInTheDocument();
  });

  it("UP-12: answering Yes to the question listed first does not show the inline check", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    const first = screen.getAllByRole("radiogroup")[0];

    await userEvent.setup().click(within(first).getByText("Yes"));

    expect(screen.queryByLabelText("Paste the message here")).not.toBeInTheDocument();
  });

  it("UP-13: answers are stored by question id, not as a list", () => {
    function Wrapper({ children }: { children: ReactNode }) {
      return <PrototypeProvider>{children}</PrototypeProvider>;
    }
    const { result } = renderHook(() => usePrototype(), { wrapper: Wrapper });

    act(() => result.current.startPayment(NEW_PAYEE_PAYMENT));

    expect(Array.isArray(result.current.answers)).toBe(false);
  });
});

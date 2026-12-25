import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerQuestion as answer } from "./answerQuestion";
import QuestionsPage from "../app/questions/page";

// SS-16: a calm note under the other scam questions after Yes.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

const NOTES = [
  {
    id: "SS-16.1",
    index: 1,
    text: "Being rushed is a good reason to slow down. A real request can wait while you check it.",
  },
  {
    id: "SS-16.2",
    index: 2,
    text: "Being asked to keep a payment secret is a good reason to pause. You can talk it over with someone you trust, or call us.",
  },
  {
    id: "SS-16.3",
    index: 3,
    text: "No real bank, government office, or company asks to be paid with gift cards or crypto.",
  },
];

describe("Scam questions screen — answer notes", () => {
  for (const { id, index, text } of NOTES) {
    it(`${id}: shows its note with an icon after answering Yes`, async () => {
      renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
      expect(screen.queryByText(text)).not.toBeInTheDocument();
      await answer(index, "Yes");
      const note = (await screen.findByText(text)).closest("[data-testid='answer-note']");
      expect(note).not.toBeNull();
      expect(note?.querySelector("svg")).not.toBeNull();
    });

    it(`SS-16.4: the note for question ${index} is at least 18px and does not say scam`, async () => {
      renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
      await answer(index, "Yes");
      const el = await screen.findByText(text);
      expect(["md", "lg", "xl"]).toContain(el.getAttribute("data-size"));
      expect(el.textContent ?? "").not.toMatch(/scam/i);
    });

    it(`SS-16.5: changing the answer to No removes the note (${id})`, async () => {
      renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
      await answer(index, "Yes");
      await screen.findByText(text);
      await answer(index, "No");
      expect(screen.queryByText(text)).not.toBeInTheDocument();
      expect(screen.queryByTestId("answer-note")).not.toBeInTheDocument();
    });
  }

  it("SS-16.6: the first question shows no note after Yes", async () => {
    renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    await answer(0, "Yes");
    expect(screen.queryByTestId("answer-note")).not.toBeInTheDocument();
  });
});

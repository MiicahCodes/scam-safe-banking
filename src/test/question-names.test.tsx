import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import QuestionsPage from "../app/questions/page";
import { YesNoQuestion } from "../components/YesNoQuestion";

// UP-09: a screen reader announces each question together with its Yes and No options.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const QUESTIONS = [
  "Did someone contact you first asking you to make this payment?",
  "Is someone pressuring you to pay quickly?",
  "Did someone ask you to keep this payment secret?",
  "Were you asked to buy gift cards or crypto?",
];

describe("Yes/No question names", () => {
  it("UP-09: the Yes/No options are named by the question text", () => {
    renderScreen(<YesNoQuestion text="Is this a test?" value={null} onChange={() => {}} />);

    expect(screen.getByRole("radiogroup", { name: "Is this a test?" })).toBeInTheDocument();
  });

  for (const question of QUESTIONS) {
    it(`UP-09: on the questions screen, "${question}" names its options`, () => {
      renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);

      expect(screen.getByRole("radiogroup", { name: question })).toBeInTheDocument();
    });
  }
});

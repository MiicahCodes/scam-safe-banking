import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { answerQuestion } from "./answerQuestion";
import { choosePayee, submitSendForm, typeAmount } from "./sendFormSteps";
import SendPage from "../app/send/page";
import QuestionsPage from "../app/questions/page";
import HeldPage from "../app/held/page";
import SentPage from "../app/sent/page";
import * as api from "../lib/api";
import { ACCOUNT, ok, paymentView } from "./apiFixtures";

// UP-08c and UP-18b: once a payment is sent or cancelled it is no longer in progress,
// so the screens that need a payment in progress send the customer back to /send.
// /sent still shows the payee and amount.

const calls = vi.hoisted(() => [] as string[]);
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (path: string) => calls.push(`push ${path}`),
    replace: (path: string) => calls.push(`replace ${path}`),
  }),
}));

vi.mock("@/lib/api");

const user = userEvent.setup();

beforeEach(() => {
  calls.length = 0;
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.createPayment).mockResolvedValue(
    ok({ payment: paymentView({ payee: "Dr. Patel", amountCents: 8_900, isNewPayee: false, status: "sent" }), pauseReasons: [] }),
  );
  vi.mocked(api.submitAnswers).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.releasePayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
});

describe("After a payment is sent", () => {
  it("UP-08c: after a quick send, /questions sends the customer back to /send", async () => {
    const { showScreen } = renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");
    await typeAmount("89");
    await submitSendForm();
    await waitFor(() => expect(calls).toContain("push /sent"));
    calls.length = 0;

    showScreen(<QuestionsPage />);

    expect(calls).toEqual(["replace /send"]);
  });

  it("UP-18b: after a quick send, /sent shows the payee and amount", async () => {
    const { showScreen } = renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");
    await typeAmount("89");
    await submitSendForm();

    showScreen(<SentPage />);

    expect(screen.getByText("Your payment of $89.00 to Dr. Patel has been sent.")).toBeInTheDocument();
  });

  it("UP-08c: after the questions are all No, /held sends the customer back to /send", async () => {
    const { showScreen } = renderScreen(<QuestionsPage />, NEW_PAYEE_PAYMENT);
    for (let i = 0; i < 4; i++) await answerQuestion(i, "No");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(calls).toContain("push /sent"));
    calls.length = 0;

    showScreen(<HeldPage />);

    expect(calls).toEqual(["replace /send"]);
  });

  it("UP-08c: after Release anyway, /questions sends the customer back to /send", async () => {
    const { showScreen } = renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    await waitFor(() => expect(calls).toContain("push /sent"));
    calls.length = 0;

    showScreen(<QuestionsPage />);

    expect(calls).toEqual(["replace /send"]);
  });

  it("UP-18b: after Release anyway, /sent shows the payee and amount", async () => {
    const { showScreen } = renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));

    showScreen(<SentPage />);

    expect(screen.getByText("Your payment of $600.00 to Alex Rivera has been sent.")).toBeInTheDocument();
  });

  it("UP-08c: after Yes, send in the confirm dialog, /questions sends the customer back to /send", async () => {
    const { showScreen } = renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, {
      holdReason: "suspicious-message",
    });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    const dialog = await screen.findByRole("dialog", { name: "Are you sure?" });
    await user.click(within(dialog).getByRole("button", { name: "Yes, send $600.00" }));
    await waitFor(() => expect(calls).toContain("push /sent"));
    calls.length = 0;

    showScreen(<QuestionsPage />);

    expect(calls).toEqual(["replace /send"]);
  });
});

describe("After a payment is cancelled", () => {
  it("UP-08c: after Cancel payment, /questions sends the customer back to /send", async () => {
    const { showScreen } = renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" });
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(calls).toContain("push /cancelled"));
    calls.length = 0;

    showScreen(<QuestionsPage />);

    expect(calls).toEqual(["replace /send"]);
  });
});

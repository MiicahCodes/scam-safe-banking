import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import CheckPage from "../app/check/page";
import HeldPage from "../app/held/page";
import * as api from "../lib/api";
import { answerCheck, ok, paymentView } from "./apiFixtures";

// UP-17 and UP-21: cancelling a held payment from the check result takes the customer to
// the Payment cancelled screen and clears the payment, like Cancel payment on the held screen.

const calls = vi.hoisted(() => [] as string[]);
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (path: string) => calls.push(`push ${path}`),
    replace: (path: string) => calls.push(`replace ${path}`),
  }),
}));

vi.mock("@/lib/api");

const user = userEvent.setup();

async function checkSuspiciousMessage() {
  await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
  await user.click(screen.getByRole("button", { name: "Check this message" }));
  return screen.findByRole("button", { name: "Cancel my held payment" });
}

beforeEach(() => {
  calls.length = 0;
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
});

describe("Cancel my held payment", () => {
  it("UP-21: goes to /cancelled so the customer sees that nothing was sent", async () => {
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { paymentStatus: "held", holdReason: "questions" });

    await user.click(await checkSuspiciousMessage());

    await waitFor(() => expect(calls).toEqual(["push /cancelled"]));
  });

  it("UP-17: clears the payment, so the held screen sends the customer back to /send", async () => {
    const { showScreen } = renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, {
      paymentStatus: "held",
      holdReason: "questions",
    });
    await user.click(await checkSuspiciousMessage());
    await waitFor(() => expect(calls).toEqual(["push /cancelled"]));
    calls.length = 0;

    showScreen(<HeldPage />);

    expect(calls).toEqual(["replace /send"]);
  });
});

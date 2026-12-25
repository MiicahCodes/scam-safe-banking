import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import { choosePayee, submitSendForm as submit, typeAmount } from "./sendFormSteps";
import SendPage from "../app/send/page";
import * as api from "../lib/api";
import { ACCOUNT, ok, paymentView } from "./apiFixtures";

// UP-06, UP-07, UP-08, UP-08a, UP-08b: the Send money form.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@/lib/api");

const user = userEvent.setup();

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.createPayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }), pauseReasons: [] }));
});

describe("Send money form — errors", () => {
  it("UP-07: no payee shows an error and does not navigate", async () => {
    renderScreen(<SendPage />);
    await typeAmount("50");

    await submit();

    expect(screen.getByText("Please choose who you're paying.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("UP-08a: an empty amount shows the valid amount error", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");

    await submit();

    expect(screen.getByText("Please enter a valid amount.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  // Not reachable today: the Amount field has min={0.01}, so a typed 0 is clamped to $0.01 on blur
  // and submitted as a valid payment. validatePayment's own tests cover the rule. Needs a review task.
  it.todo("UP-08: an amount of zero shows the greater than zero error");

  it("UP-08b: an amount over the balance shows the not enough money error", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");
    await typeAmount("20000");

    await submit();

    expect(
      screen.getByText("You don't have enough in your account for this payment."),
    ).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("Send money form — where it goes", () => {
  it("UP-06: a known payee with a small amount and no keyword goes to /sent", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");
    await typeAmount("89");

    await submit();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("UP-06: a new payee with $500 or more goes to /questions", async () => {
    vi.mocked(api.createPayment).mockResolvedValue(
      ok({ payment: paymentView({ status: "paused" }), pauseReasons: [{ kind: "new-payee-large-amount" }] }),
    );
    renderScreen(<SendPage />);
    await choosePayee("Someone new");
    await user.type(await screen.findByLabelText("Their name"), "Alex Rivera");
    await typeAmount("600");

    await submit();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/questions"));
  });

  it("UP-06: a scam keyword in the note goes to /questions", async () => {
    vi.mocked(api.createPayment).mockResolvedValue(
      ok({
        payment: paymentView({ status: "paused", isNewPayee: false }),
        pauseReasons: [{ kind: "memo-keyword", keyword: "gift card" }],
      }),
    );
    renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");
    await typeAmount("50");
    await user.type(screen.getByLabelText("What's this payment for?"), "buy a gift card");

    await submit();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/questions"));
  });

  it("UP-06: a new payee with a small amount and no keyword goes to /sent", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Someone new");
    await user.type(await screen.findByLabelText("Their name"), "Alex Rivera");
    await typeAmount("40");

    await submit();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("a new payee with no name shows Please enter their name on the name field, not the payee box", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Someone new");
    await typeAmount("600");

    await submit();

    const name = await screen.findByLabelText("Their name");
    expect(name).toHaveAccessibleDescription("Please enter their name.");
    expect(screen.queryByText("Please choose who you're paying.")).not.toBeInTheDocument();
    expect(api.createPayment).not.toHaveBeenCalled();
  });
});

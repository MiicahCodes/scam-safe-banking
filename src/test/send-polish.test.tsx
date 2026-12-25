import { useEffect } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import { choosePayee, submitSendForm, typeAmount } from "./sendFormSteps";
import { ACCOUNT, failed, ok } from "./apiFixtures";
import SendPage from "../app/send/page";
import { usePrototype } from "../lib/prototypeState";
import { useResetDemo } from "../lib/useResetDemo";
import * as api from "../lib/api";
import type { CurrentPayment } from "../types/payment";

// PD-5: the Send money screen's look and the form reset.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api");

const PAYMENT: CurrentPayment = {
  id: "pay-1",
  payee: "Dr. Patel",
  amountCents: 5_000,
  memo: "",
  isNewPayee: false,
};

type Prototype = ReturnType<typeof usePrototype>;
type Reset = ReturnType<typeof useResetDemo>;
const captured: { state?: Prototype; reset?: Reset } = {};

/** Sits beside the page in the same tree and hands the shared actions to the test. */
function Probe() {
  const state = usePrototype();
  const reset = useResetDemo(() => {});
  useEffect(() => {
    captured.state = state;
    captured.reset = reset;
  });
  return null;
}

/**
 * The page and the probe stay in one React tree. Re-showing the same tree models Next's
 * hidden page under cacheComponents, which keeps the page's state while it is away.
 */
function Harness() {
  return (
    <>
      <Probe />
      <SendPage />
    </>
  );
}

beforeEach(() => {
  router.push.mockClear();
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.createPayment).mockResolvedValue(failed());
  vi.mocked(api.resetDemo).mockResolvedValue(ok({ reset: true as const }));
});

function payeeInput() {
  return screen.getAllByLabelText("Who are you paying?")[0];
}

/** Fills every field, then submits so the form also shows a submit error. */
async function fillAndFailToSubmit() {
  const user = userEvent.setup();
  await choosePayee("Dr. Patel");
  await typeAmount("50");
  await user.type(screen.getByLabelText("What's this payment for?"), "Birthday money");
  await submitSendForm();
  expect(await screen.findByText(failed().message)).toBeInTheDocument();
  expect(payeeInput()).toHaveValue("Dr. Patel");
  expect(screen.getByLabelText("Amount")).toHaveValue("$50");
  expect(screen.getByLabelText("What's this payment for?")).toHaveValue("Birthday money");
}

function expectEmptyForm() {
  expect(payeeInput()).toHaveValue("");
  expect(screen.getByLabelText("Amount")).toHaveValue("");
  expect(screen.getByLabelText("What's this payment for?")).toHaveValue("");
  expect(screen.queryByText(failed().message)).not.toBeInTheDocument();
  expect(screen.queryByText("Please choose who you're paying.")).not.toBeInTheDocument();
  expect(screen.queryByText("Please enter a valid amount.")).not.toBeInTheDocument();
}

describe("Send money — look (PD-5.1 to PD-5.3)", () => {
  it("PD-5.1: shows the back link with an arrow, the title, and the calm line with a shield-check icon", async () => {
    renderScreen(<SendPage />);
    const link = screen.getByRole("link", { name: /Back to account/ });
    expect(link).toHaveAttribute("href", "/");
    const hasArrow =
      (link.textContent ?? "").includes("←") || link.querySelector("svg.tabler-icon-arrow-left") !== null;
    expect(hasArrow).toBe(true);
    expect(screen.getByRole("heading", { name: "Send money" })).toBeInTheDocument();
    const line = screen.getByText("We'll check anything unusual before it goes.");
    expect(line.parentElement?.querySelector("svg.tabler-icon-shield-check")).not.toBeNull();
  });

  it("PD-5.2: shows the three fields in one card with their labels, placeholders, and prefix", async () => {
    renderScreen(<SendPage />);
    const payee = payeeInput();
    const amount = screen.getByLabelText("Amount");
    const memo = screen.getByLabelText("What's this payment for?");
    expect(payee).toHaveAttribute("placeholder", "Choose a payee");
    expect(amount).toHaveAttribute("placeholder", "0.00");
    expect(memo).toHaveAttribute("placeholder", "Optional memo");

    const button = screen.getByRole("button", { name: "Continue" });
    const card = payee.closest(".mantine-Paper-root");
    expect(card).not.toBeNull();
    for (const el of [amount, memo, button]) {
      expect(el.closest(".mantine-Paper-root")).toBe(card);
    }

    await userEvent.setup().type(amount, "50");
    expect(amount).toHaveValue("$50");
  });

  it("PD-5.2: the Continue button is full width", () => {
    renderScreen(<SendPage />);
    expect(screen.getByRole("button", { name: "Continue" })).toHaveAttribute("data-block", "true");
  });

  it("PD-5.3: the amount field has no stepper arrows", () => {
    renderScreen(<SendPage />);
    const amount = screen.getByLabelText("Amount");
    const wrapper = amount.closest(".mantine-InputWrapper-root") ?? amount.parentElement;
    expect(wrapper?.querySelector(".mantine-NumberInput-controls")).toBeNull();
    expect(wrapper?.querySelector("[class*='NumberInput-control']")).toBeNull();
    expect(wrapper?.querySelectorAll("button")).toHaveLength(0);
  });
});

describe("Send money — form resets (PD-5.4, PD-5.5)", () => {
  it("PD-5.4: shows an empty form with no error after the payment was sent", async () => {
    const view = renderScreen(<Harness />);
    await fillAndFailToSubmit();

    act(() => {
      captured.state?.startPayment(PAYMENT);
      captured.state?.finishPayment();
    });
    view.showScreen(<Harness />);

    expectEmptyForm();
  });

  it("PD-5.4: shows an empty form with no error after the payment was cancelled", async () => {
    const view = renderScreen(<Harness />);
    await fillAndFailToSubmit();

    act(() => {
      captured.state?.startPayment(PAYMENT);
      captured.state?.holdPayment("questions");
      captured.state?.clearPayment();
    });
    view.showScreen(<Harness />);

    expectEmptyForm();
  });

  it("PD-5.4: shows an empty form with no error after the payment was discarded", async () => {
    const view = renderScreen(<Harness />);
    await fillAndFailToSubmit();

    act(() => {
      captured.state?.startPayment(PAYMENT);
      captured.state?.clearPayment();
    });
    view.showScreen(<Harness />);

    expectEmptyForm();
  });

  it("PD-5.5: shows an empty form with no error after Reset demo runs", async () => {
    const view = renderScreen(<Harness />);
    await fillAndFailToSubmit();

    await act(async () => {
      await captured.reset?.reset();
    });
    await waitFor(() => expect(api.resetDemo).toHaveBeenCalled());
    view.showScreen(<Harness />);

    expectEmptyForm();
  });
});

import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { formatCents } from "../lib/format";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { ACCOUNT, failed, ok, paymentView, UNREACHABLE } from "./apiFixtures";
import { heightInPixels } from "./css";
import DashboardPage from "../app/page";
import { usePrototype } from "../lib/prototypeState";
import type { AccountSummary } from "../types/api";
import type { MessageCheckResult } from "../types/messageCheck";
import * as api from "../lib/api";

// UP-04: the Dashboard has a Send money button and a Check a message card.
// SS-8.4, SS-8.5, SS-11.1 to SS-11.5, SS-12.1, SS-12.3 to SS-12.5: the summary and Reset demo.
vi.mock("@/lib/api");
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const user = userEvent.setup();

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.resetDemo).mockResolvedValue(ok({ reset: true }));
});

describe("Dashboard", () => {
  it("UP-04: Send money is a button that goes to /send", () => {
    renderScreen(<DashboardPage />);

    expect(screen.getByRole("link", { name: "Send money" })).toHaveAttribute("href", "/send");
  });

  it("UP-04: the Check a message card says what it is for", () => {
    renderScreen(<DashboardPage />);

    expect(
      screen.getByText("Got a message that says it's from us? Check it here."),
    ).toBeInTheDocument();
  });

  it("UP-04: the Check a message button goes to /check and has no back arrow", () => {
    renderScreen(<DashboardPage />);

    const button = screen.getByRole("link", { name: "Check a message" });

    expect(button).toHaveAttribute("href", "/check");
    expect(button.textContent).not.toContain("←");
  });

  it("UP-04: the Check a message card comes after the balance card", () => {
    renderScreen(<DashboardPage />);

    const balance = screen.getByText("Available balance");
    const card = screen.getByText("Got a message that says it's from us? Check it here.");

    expect(balance.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("Dashboard greeting", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  for (const [label, hour] of [["afternoon", 15], ["evening", 21]] as const) {
    it(`UP-03: the greeting is not "Good morning" in the ${label}`, () => {
      // Only the clock is faked, so Mantine and Testing Library keep working normally.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2026, 11, 24, hour, 0));

      renderScreen(<DashboardPage />);

      expect(screen.queryByText(/Good morning/)).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: /Margaret/ })).toBeInTheDocument();
    });
  }
});

const SUMMARY: AccountSummary = {
  ...ACCOUNT,
  balanceCents: 1_000_000,
  recentPayments: [
    { id: "p-1", payee: "Water Board", amountCents: 8_900, createdAt: "2026-12-20T12:00:00.000Z", status: "sent" },
    { id: "p-2", payee: "Alex Rivera", amountCents: 60_000, createdAt: "2026-12-23T12:00:00.000Z", status: "held" },
  ],
};

// The rows are no longer table rows (PD-3.3), so find a row as the smallest ancestor of the
// payee name that also holds the payee's amount.
function rowOf(payee: string): HTMLElement {
  const amount = SUMMARY.recentPayments.find((p) => p.payee === payee);
  if (!amount) throw new Error(`No payment for ${payee}`);
  const text = formatCents(amount.amountCents);
  let node: HTMLElement | null = screen.getByText(payee);
  while (node && !within(node).queryByText(text)) node = node.parentElement;
  if (!node) throw new Error(`No row for ${payee}`);
  return node;
}

const SUSPICIOUS: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };

describe("Dashboard summary", () => {
  it("SS-11.1: the balance and recent payments come from getAccount", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
    renderScreen(<DashboardPage />);

    expect(await screen.findByText("$10,000.00")).toBeInTheDocument();
    expect(screen.getByText("Water Board")).toBeInTheDocument();
    expect(screen.getByText("$89.00")).toBeInTheDocument();
    expect(screen.getByText("Alex Rivera")).toBeInTheDocument();
    expect(screen.queryByText("$12,450.00")).not.toBeInTheDocument();
  });

  it("SS-11.4: shows 'Loading your account…' until the summary arrives", async () => {
    renderScreen(<DashboardPage />);

    expect(screen.getByText("Loading your account…")).toBeInTheDocument();
    expect(await screen.findByText("$12,450.00")).toBeInTheDocument();
    expect(screen.queryByText("Loading your account…")).not.toBeInTheDocument();
  });

  it("SS-11.5: shows the error and a Try again button that loads the summary again", async () => {
    vi.mocked(api.getAccount)
      .mockResolvedValueOnce(failed())
      .mockResolvedValueOnce(ok(SUMMARY));
    renderScreen(<DashboardPage />);

    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("$10,000.00")).toBeInTheDocument();
    expect(api.getAccount).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(UNREACHABLE)).not.toBeInTheDocument();
  });

  it("SS-11.2: a fresh render after a send shows the lower balance", async () => {
    vi.mocked(api.getAccount)
      .mockResolvedValueOnce(ok(ACCOUNT))
      .mockResolvedValueOnce(ok({ ...ACCOUNT, balanceCents: 1_185_000 }));
    const first = renderScreen(<DashboardPage />);
    expect(await screen.findByText("$12,450.00")).toBeInTheDocument();
    first.unmount();

    renderScreen(<DashboardPage />);

    expect(await screen.findByText("$11,850.00")).toBeInTheDocument();
    expect(screen.queryByText("$12,450.00")).not.toBeInTheDocument();
  });

  it("SS-11.3: a fresh render after a cancel shows the same balance", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
    const first = renderScreen(<DashboardPage />);
    expect(await screen.findByText("$12,450.00")).toBeInTheDocument();
    first.unmount();

    renderScreen(<DashboardPage />);

    expect(await screen.findByText("$12,450.00")).toBeInTheDocument();
    expect(api.getAccount).toHaveBeenCalledTimes(2);
  });
});

describe("Dashboard recent payment status", () => {
  // PD-3.5 renamed the chip from "On hold" to "Held" and dropped the icon. The text label
  // still keeps the status from relying on colour alone.
  it("SS-8.4: a held row shows a 'Held' chip with a text label", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
    renderScreen(<DashboardPage />);

    const label = await screen.findByText("Held");

    expect(label.closest(".mantine-Badge-root")).not.toBeNull();
    expect(rowOf("Alex Rivera")).toContainElement(label);
  });

  it("SS-8.5: a sent row does not show 'Held'", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(
      ok({ ...SUMMARY, recentPayments: [SUMMARY.recentPayments[0]] }),
    );
    renderScreen(<DashboardPage />);

    expect(await screen.findByText("Water Board")).toBeInTheDocument();
    expect(screen.queryByText("Held")).not.toBeInTheDocument();
  });
});

describe("Dashboard recent payments empty state", () => {
  // PD-4.2: the empty card replaced the old text.
  it("SS-8.1: an empty recentPayments list shows 'No payments yet'", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok({ ...SUMMARY, recentPayments: [] }));
    renderScreen(<DashboardPage />);

    expect(await screen.findByText("No payments yet")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("SS-11.4: while loading, the Recent payments card shows no table and no empty text", () => {
    vi.mocked(api.getAccount).mockReturnValue(new Promise(() => {}));
    renderScreen(<DashboardPage />);

    expect(screen.getByText("Loading your account…")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText("No payments yet")).not.toBeInTheDocument();
  });

  it("SS-11.5: after a load error, the Recent payments card shows no table and no empty text", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(failed());
    renderScreen(<DashboardPage />);

    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText("No payments yet")).not.toBeInTheDocument();
  });
});

function PaymentProbe() {
  const { currentPayment, answers, messageCheckResult, setAnswers } = usePrototype();
  return (
    <div>
      <span>payment: {currentPayment ? currentPayment.payee : "none"}</span>
      <span>answers: {Object.keys(answers).length}</span>
      <span>check: {messageCheckResult ? "present" : "none"}</span>
      <button onClick={() => setAnswers({ "contacted-first": "yes" })}>Add answer</button>
    </div>
  );
}

describe("Reset demo", () => {
  it("SS-15.4: the Reset demo button is hidden when the summary says demo mode is off", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok({ ...ACCOUNT, demoMode: false }));
    renderScreen(<DashboardPage />);
    await screen.findByText("$12,450.00");
    expect(screen.queryByRole("button", { name: "Reset demo" })).not.toBeInTheDocument();
    expect(screen.queryByText("Puts the demo back the way it started.")).not.toBeInTheDocument();
  });
  it("SS-15.4: the Reset demo button shows when the summary says demo mode is on", async () => {
    renderScreen(<DashboardPage />);
    expect(await screen.findByRole("button", { name: "Reset demo" })).toBeInTheDocument();
  });
  it("SS-12.1: the Reset demo button is subtle, 44px tall, and has a help line", async () => {
    renderScreen(<DashboardPage />);

    const button = await screen.findByRole("button", { name: "Reset demo" });

    expect(button).toHaveAttribute("data-variant", "subtle");
    expect(heightInPixels(button.style.minHeight)).toBeGreaterThanOrEqual(44);
    expect(screen.getByText("Puts the demo back the way it started.")).toBeInTheDocument();
  });

  it("SS-12.3: a successful reset loads the summary again", async () => {
    vi.mocked(api.getAccount)
      .mockResolvedValueOnce(ok(SUMMARY))
      .mockResolvedValueOnce(ok(ACCOUNT));
    renderScreen(<DashboardPage />);
    expect(await screen.findByText("$10,000.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset demo" }));

    expect(await screen.findByText("$12,450.00")).toBeInTheDocument();
    expect(api.resetDemo).toHaveBeenCalledTimes(1);
    expect(api.getAccount).toHaveBeenCalledTimes(2);
  });

  it("SS-12.4: a successful reset clears the payment, answers, and check result", async () => {
    renderScreen(
      <>
        <DashboardPage />
        <PaymentProbe />
      </>,
      NEW_PAYEE_PAYMENT,
      { messageCheckResult: SUSPICIOUS },
    );
    await user.click(screen.getByRole("button", { name: "Add answer" }));
    expect(screen.getByText("payment: Alex Rivera")).toBeInTheDocument();
    expect(screen.getByText("answers: 1")).toBeInTheDocument();
    expect(screen.getByText("check: present")).toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "Reset demo" }));

    expect(await screen.findByText("payment: none")).toBeInTheDocument();
    expect(screen.getByText("answers: 0")).toBeInTheDocument();
    expect(screen.getByText("check: none")).toBeInTheDocument();
  });

  it("SS-12.5: a failed reset shows an error note and keeps the view", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
    vi.mocked(api.resetDemo).mockResolvedValue(failed());
    renderScreen(
      <>
        <DashboardPage />
        <PaymentProbe />
      </>,
      NEW_PAYEE_PAYMENT,
    );
    expect(await screen.findByText("$10,000.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset demo" }));

    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    await waitFor(() => expect(api.resetDemo).toHaveBeenCalledTimes(1));
    expect(screen.getByText("$10,000.00")).toBeInTheDocument();
    expect(screen.getByText("Water Board")).toBeInTheDocument();
    expect(screen.getByText("payment: Alex Rivera")).toBeInTheDocument();
    expect(api.getAccount).toHaveBeenCalledTimes(1);
  });
});

function StateProbe() {
  const { currentPayment, paymentStatus, holdReason, messageCheckResult } = usePrototype();
  return (
    <div>
      <span>payment: {currentPayment ? JSON.stringify(currentPayment) : "none"}</span>
      <span>status: {paymentStatus}</span>
      <span>reason: {holdReason ?? "none"}</span>
      <span>check: {messageCheckResult ? JSON.stringify(messageCheckResult) : "none"}</span>
    </div>
  );
}
describe("Review a held payment", () => {
  beforeEach(() => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
  });
  it("SS-14.4: a held row shows a Review payment button at least 44px tall", async () => {
    renderScreen(<DashboardPage />);
    const button = await screen.findByRole("button", { name: "Review payment" });
    expect(heightInPixels(button.style.minHeight)).toBeGreaterThanOrEqual(44);
    expect(rowOf("Alex Rivera")).toContainElement(button);
  });
  it("SS-14.4: a sent row does not show Review payment", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(
      ok({ ...SUMMARY, recentPayments: [SUMMARY.recentPayments[0]] }),
    );
    renderScreen(<DashboardPage />);
    expect(await screen.findByText("Water Board")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Review payment" })).not.toBeInTheDocument();
  });
  it("SS-14.5: choosing it loads the payment, restores it in state, and goes to /held", async () => {
    vi.mocked(api.getPayment).mockResolvedValue(
      ok({
        payment: paymentView({
          id: "p-2",
          status: "held",
          holdReason: "suspicious-message",
          messageCheck: SUSPICIOUS,
        }),
      }),
    );
    renderScreen(
      <>
        <DashboardPage />
        <StateProbe />
      </>,
    );
    await user.click(await screen.findByRole("button", { name: "Review payment" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/held"));
    expect(api.getPayment).toHaveBeenCalledWith("p-2");
    expect(screen.getByText(/"id":"p-2"/)).toBeInTheDocument();
    expect(screen.getByText(/"payee":"Alex Rivera"/)).toBeInTheDocument();
    expect(screen.getByText(/"amountCents":60000/)).toBeInTheDocument();
    expect(screen.getByText("status: held")).toBeInTheDocument();
    expect(screen.getByText("reason: suspicious-message")).toBeInTheDocument();
    expect(screen.getByText(/"codeVerdict":"no-record"/)).toBeInTheDocument();
  });
  it("SS-14.6: a payment no longer held shows the message and stays on the Dashboard", async () => {
    vi.mocked(api.getPayment).mockResolvedValue(
      ok({ payment: paymentView({ id: "p-2", status: "sent" }) }),
    );
    renderScreen(
      <>
        <DashboardPage />
        <StateProbe />
      </>,
    );
    await user.click(await screen.findByRole("button", { name: "Review payment" }));
    expect(
      await screen.findByText("This payment has already been dealt with."),
    ).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText("payment: none")).toBeInTheDocument();
  });
  it("SS-14.6: a failed load shows the error and stays on the Dashboard", async () => {
    vi.mocked(api.getPayment).mockResolvedValue(failed());
    renderScreen(<DashboardPage />);
    await user.click(await screen.findByRole("button", { name: "Review payment" }));
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText("Alex Rivera")).toBeInTheDocument();
  });
});

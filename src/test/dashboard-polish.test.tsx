import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import { ACCOUNT, failed, ok, paymentView, UNREACHABLE } from "./apiFixtures";
import { heightInPixels } from "./css";
import DashboardPage from "../app/page";
import type { AccountSummary } from "../types/api";
import * as api from "../lib/api";

// PD-3 and PD-4: the Dashboard and the empty Dashboard (mockups 01 and 02).
vi.mock("@/lib/api");
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const user = userEvent.setup();

const SEED: AccountSummary = {
  ...ACCOUNT,
  balanceCents: 1_245_000,
  recentPayments: [
    { id: "p-4", payee: "Alex Rivera", amountCents: 90_000, createdAt: "2026-12-24T12:00:00.000Z", status: "held" },
    { id: "p-1", payee: "Water Board", amountCents: 8_900, createdAt: "2026-12-10T12:00:00.000Z", status: "sent" },
    { id: "p-2", payee: "Dr. Patel", amountCents: 15_000, createdAt: "2026-12-05T12:00:00.000Z", status: "sent" },
    { id: "p-3", payee: "Corner Deli", amountCents: 2_350, createdAt: "2026-12-01T12:00:00.000Z", status: "sent" },
  ],
};

/** The smallest ancestor of the payee name that also holds that payment's amount, so the test does not depend on the markup. */
function rowOf(payee: string, amount: string): HTMLElement {
  let node: HTMLElement | null = screen.getByText(payee);
  while (node && !within(node).queryByText(amount)) node = node.parentElement;
  if (!node) throw new Error(`No row holds ${payee} and ${amount}`);
  return node;
}

const ROWS = [
  { payee: "Alex Rivera", amount: "$900.00", date: /Dec 24/, tile: "AR", chip: "Held" },
  { payee: "Water Board", amount: "$89.00", date: /Dec 10/, tile: "WB", chip: "Sent" },
  { payee: "Dr. Patel", amount: "$150.00", date: /Dec 5/, tile: "DP", chip: "Sent" },
  { payee: "Corner Deli", amount: "$23.50", date: /Dec 1\b/, tile: "CD", chip: "Sent" },
];

beforeEach(() => {
  router.push.mockClear();
  vi.mocked(api.getAccount).mockResolvedValue(ok(SEED));
  vi.mocked(api.resetDemo).mockResolvedValue(ok({ reset: true }));
});

describe("Dashboard balance card", () => {
  it("PD-3.1: welcomes Margaret by first name, with the Demo chip", async () => {
    renderScreen(<DashboardPage />);
    await screen.findByText("$12,450.00");

    expect(screen.getByText("Welcome back, Margaret")).toBeInTheDocument();
    const chip = screen.getByText("Demo");
    expect(chip.closest(".mantine-Badge-root")).not.toBeNull();
  });

  it("PD-3.1: shows the balance as a large heading above 'Available balance'", async () => {
    renderScreen(<DashboardPage />);

    const balance = await screen.findByRole("heading", { name: "$12,450.00" });
    const label = screen.getByText("Available balance");

    expect(balance.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("PD-3.1: takes the first name from the owner name in the summary", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok({ ...SEED, ownerName: "Ruth Alvarez" }));
    renderScreen(<DashboardPage />);

    expect(await screen.findByText("Welcome back, Ruth")).toBeInTheDocument();
  });
});

describe("Dashboard action cards", () => {
  it("PD-3.2: 'Send money' is a link to /send, at least 44px tall, with a paper-plane icon", () => {
    renderScreen(<DashboardPage />);

    const card = screen.getByRole("link", { name: "Send money" });

    expect(card).toHaveAttribute("href", "/send");
    expect(heightInPixels(card.style.minHeight)).toBeGreaterThanOrEqual(44);
    expect(card.querySelector("svg.tabler-icon-send")).not.toBeNull();
  });

  it("PD-3.2: 'Check a message' is a link to /check, at least 44px tall, with a shield-check icon", () => {
    renderScreen(<DashboardPage />);

    const card = screen.getByRole("link", { name: "Check a message" });

    expect(card).toHaveAttribute("href", "/check");
    expect(heightInPixels(card.style.minHeight)).toBeGreaterThanOrEqual(44);
    expect(card.querySelector("svg.tabler-icon-shield-check")).not.toBeNull();
  });

  it("PD-3.2: the two cards sit side by side below the balance card", () => {
    renderScreen(<DashboardPage />);

    const send = screen.getByRole("link", { name: "Send money" });
    const check = screen.getByRole("link", { name: "Check a message" });
    const balance = screen.getByText("Available balance");

    expect(balance.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(send.parentElement).toBe(check.parentElement);
  });
});

describe("Dashboard recent payments", () => {
  it("PD-3.3: one 'Recent payments' card holds one row per payment", async () => {
    renderScreen(<DashboardPage />);
    await screen.findByText("Water Board");

    expect(screen.getByRole("heading", { name: "Recent payments" })).toBeInTheDocument();
    for (const { payee, amount } of ROWS) expect(rowOf(payee, amount)).toBeInTheDocument();
  });

  for (const { payee, amount, date, tile, chip } of ROWS) {
    it(`PD-3.3: the ${payee} row shows the name, date, amount, and chip`, async () => {
      renderScreen(<DashboardPage />);
      await screen.findByText(payee);

      const row = rowOf(payee, amount);

      expect(within(row).getByText(date)).toBeInTheDocument();
      expect(within(row).getByText(amount)).toBeInTheDocument();
      expect(within(row).getByText(chip).closest(".mantine-Badge-root")).not.toBeNull();
    });

    it(`PD-3.4: the ${payee} row has the initials tile ${tile}`, async () => {
      renderScreen(<DashboardPage />);
      await screen.findByText(payee);

      expect(within(rowOf(payee, amount)).getByText(tile)).toBeInTheDocument();
    });
  }

  it("PD-3.5: chips read 'Sent' and 'Held' in sentence case, and 'On hold' is gone", async () => {
    renderScreen(<DashboardPage />);
    await screen.findByText("Water Board");

    expect(screen.getAllByText("Sent")).toHaveLength(3);
    expect(screen.getAllByText("Held")).toHaveLength(1);
    expect(screen.queryByText("On hold")).not.toBeInTheDocument();
    expect(screen.queryByText("SENT")).not.toBeInTheDocument();
  });

  it("PD-3.6: only the held row shows 'Review payment'", async () => {
    renderScreen(<DashboardPage />);
    await screen.findByText("Water Board");

    expect(screen.getAllByRole("button", { name: "Review payment" })).toHaveLength(1);
    expect(within(rowOf("Alex Rivera", "$900.00")).getByRole("button", { name: "Review payment" })).toBeInTheDocument();
    expect(within(rowOf("Water Board", "$89.00")).queryByRole("button", { name: "Review payment" })).not.toBeInTheDocument();
  });

  it("PD-3.6: 'Review payment' sits under the date, is at least 44px tall, and uses the dark amber-brown", async () => {
    renderScreen(<DashboardPage />);

    const button = await screen.findByRole("button", { name: "Review payment" });
    const date = within(rowOf("Alex Rivera", "$900.00")).getByText(/Dec 24/);

    expect(date.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(heightInPixels(button.style.minHeight)).toBeGreaterThanOrEqual(44);
    expect(button.getAttribute("style")?.toLowerCase()).toContain("#854f0b");
  });

  it("PD-3.6: choosing 'Review payment' still loads the payment and opens /held (SS-14.5)", async () => {
    vi.mocked(api.getPayment).mockResolvedValue(
      ok({ payment: paymentView({ id: "p-4", amountCents: 90_000, status: "held", holdReason: "suspicious-message" }) }),
    );
    renderScreen(<DashboardPage />);

    await user.click(await screen.findByRole("button", { name: "Review payment" }));

    expect(api.getPayment).toHaveBeenCalledWith("p-4");
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/held"));
  });
});

describe("Dashboard demo reset and states", () => {
  it("PD-3.7: Reset demo and its help line show below the cards while demo mode is on", async () => {
    renderScreen(<DashboardPage />);

    const reset = await screen.findByRole("button", { name: "Reset demo" });
    const heading = screen.getByRole("heading", { name: "Recent payments" });

    expect(heading.compareDocumentPosition(reset) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Puts the demo back the way it started.")).toBeInTheDocument();
  });

  it("PD-3.7: Reset demo is hidden when demo mode is off", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok({ ...SEED, demoMode: false }));
    renderScreen(<DashboardPage />);
    await screen.findByText("$12,450.00");

    expect(screen.queryByRole("button", { name: "Reset demo" })).not.toBeInTheDocument();
  });

  it("PD-3.7: Reset demo calls the reset and loads the summary again", async () => {
    renderScreen(<DashboardPage />);

    await user.click(await screen.findByRole("button", { name: "Reset demo" }));

    await vi.waitFor(() => expect(api.getAccount).toHaveBeenCalledTimes(2));
    expect(api.resetDemo).toHaveBeenCalledTimes(1);
  });

  it("PD-3.8: shows 'Loading your account…' and no payment rows while loading", () => {
    vi.mocked(api.getAccount).mockReturnValue(new Promise(() => {}));
    renderScreen(<DashboardPage />);

    expect(screen.getByText("Loading your account…")).toBeInTheDocument();
    expect(screen.queryByText("Water Board")).not.toBeInTheDocument();
  });

  it("PD-3.8: shows the error and a Try again button after a failed load", async () => {
    vi.mocked(api.getAccount).mockResolvedValueOnce(failed()).mockResolvedValueOnce(ok(SEED));
    renderScreen(<DashboardPage />);

    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("$12,450.00")).toBeInTheDocument();
  });
});

describe("Dashboard with no payments", () => {
  const EMPTY: AccountSummary = { ...SEED, recentPayments: [] };

  it("PD-4.1: shows a card with a receipt icon, 'No payments yet', and the help line", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(EMPTY));
    renderScreen(<DashboardPage />);

    const title = await screen.findByText("No payments yet");
    const line = screen.getByText("When you send money, it will show up here.");

    expect(screen.getByText("When you send money, it will show up here.")).toBeInTheDocument();
    let card: HTMLElement | null = title;
    while (card && !card.contains(line)) card = card.parentElement;
    expect(card?.querySelector("svg.tabler-icon-receipt")).not.toBeNull();
  });

  it("PD-4.1: the empty card replaces the 'Recent payments' card", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(EMPTY));
    renderScreen(<DashboardPage />);
    await screen.findByText("No payments yet");

    expect(screen.queryByRole("heading", { name: "Recent payments" })).not.toBeInTheDocument();
  });

  it("PD-4.2: the old text 'No recent payments yet.' is gone", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(EMPTY));
    renderScreen(<DashboardPage />);
    await screen.findByText("No payments yet");

    expect(screen.queryByText("No recent payments yet.")).not.toBeInTheDocument();
  });

  it("PD-4.3: the empty state is not shown while loading", () => {
    vi.mocked(api.getAccount).mockReturnValue(new Promise(() => {}));
    renderScreen(<DashboardPage />);

    expect(screen.queryByText("No payments yet")).not.toBeInTheDocument();
    expect(screen.queryByText("When you send money, it will show up here.")).not.toBeInTheDocument();
  });

  it("PD-4.3: the empty state is not shown after an error", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(failed());
    renderScreen(<DashboardPage />);
    await screen.findByText(UNREACHABLE);

    expect(screen.queryByText("No payments yet")).not.toBeInTheDocument();
    expect(screen.queryByText("When you send money, it will show up here.")).not.toBeInTheDocument();
  });

  it("PD-4.1: the empty state is not shown when there are payments", async () => {
    renderScreen(<DashboardPage />);
    await screen.findByText("Water Board");

    expect(screen.queryByText("No payments yet")).not.toBeInTheDocument();
  });
});

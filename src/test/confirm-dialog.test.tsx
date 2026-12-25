import { describe, it, expect, vi, beforeEach } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import HeldPage from "../app/held/page";
import * as api from "../lib/api";
import { describeConfirmFinding } from "../lib/messageFindingText";
import { BANK_PHONE_HREF } from "../lib/bank";
import { TONES } from "../lib/colors";
import { failed, ok, paymentView } from "./apiFixtures";
import type { CurrentPayment } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

// PD-8: the confirm dialog that replaces the /confirm-release page.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api");

const user = userEvent.setup();

const PAYMENT: CurrentPayment = {
  id: "pay-1",
  payee: "Alex Rivera",
  amountCents: 90_000,
  memo: "",
  isNewPayee: true,
};
const NO_RECORD: MessageCheckResult = {
  id: "check-1",
  codeVerdict: "no-record",
  linkVerdict: "not-flagged",
  phoneVerdict: "no-numbers",
};
const FINDING_TEXT = describeConfirmFinding(NO_RECORD).text;

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.releasePayment).mockReset();
  vi.mocked(api.cancelPayment).mockReset();
  vi.mocked(api.releasePayment).mockResolvedValue(ok({ payment: paymentView({ status: "sent" }) }));
  vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
});

function renderSuspiciousHold() {
  return renderScreen(<HeldPage />, PAYMENT, {
    holdReason: "suspicious-message",
    paymentStatus: "held",
    messageCheckResult: NO_RECORD,
  });
}

async function openDialog() {
  await user.click(screen.getByRole("button", { name: "Release anyway" }));
  return screen.findByRole("dialog", { name: "Are you sure?" });
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
}

describe("Opening the dialog", () => {
  it("PD-8.1: Release anyway after a suspicious message opens a dialog titled Are you sure?", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    expect(within(dialog).getByText("Are you sure?")).toBeInTheDocument();
    expect(api.releasePayment).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("PD-8.1: the dialog shows the finding text from describeConfirmFinding", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    expect(within(dialog).getByText(FINDING_TEXT)).toBeInTheDocument();
  });

  it("PD-8.1: the dialog has an alert icon in a red-tinted circle", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    const icon = dialog.querySelector('svg[class*="tabler-icon-alert"]');
    expect(icon, "alert icon").not.toBeNull();
    const circle = icon!.closest("[aria-hidden='true']") as HTMLElement | null;
    expect(circle, "icon is hidden from screen readers").not.toBeNull();
    const css = circle!.style.cssText.toLowerCase();
    const tint = TONES.danger.backgroundColor;
    expect(css.includes(tint.toLowerCase()) || css.includes(hexToRgb(tint))).toBe(true);
  });

  it("PD-8.1: no dialog is open before Release anyway is pressed", () => {
    renderSuspiciousHold();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("PD-8.1: Release anyway after the questions sends directly with no dialog", async () => {
    renderScreen(<HeldPage />, PAYMENT, { holdReason: "questions", paymentStatus: "held" });
    await user.click(screen.getByRole("button", { name: "Release anyway" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
    expect(api.releasePayment).toHaveBeenCalledWith("pay-1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("The two buttons", () => {
  it("PD-8.2: the dialog has exactly two buttons, Go back and Yes, send $900.00", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    const names = within(dialog)
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(names).toEqual(["Go back", "Yes, send $900.00"]);
  });

  it("PD-8.2: Go back is an outline button and Yes, send is the filled red button", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    expect(within(dialog).getByRole("button", { name: "Go back" }).getAttribute("data-variant")).toBe("outline");
    const yes = within(dialog).getByRole("button", { name: "Yes, send $900.00" });
    expect(yes.getAttribute("data-variant")).toBe("filled");
    expect(yes.style.cssText).toMatch(/red/);
  });

  it("PD-8.2: Go back closes the dialog and stays on the held screen", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    await user.click(within(dialog).getByRole("button", { name: "Go back" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(router.push).not.toHaveBeenCalled();
    expect(api.releasePayment).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "We're holding this payment" })).toBeInTheDocument();
  });

  it("PD-8.2: Yes, send releases the payment by id and goes to /sent", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    await user.click(within(dialog).getByRole("button", { name: "Yes, send $900.00" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
    expect(api.releasePayment).toHaveBeenCalledWith("pay-1");
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it("PD-8.2: a failed release shows the server's message and stays on the held screen", async () => {
    vi.mocked(api.releasePayment).mockResolvedValue(failed("That payment can't be released right now."));
    renderSuspiciousHold();
    const dialog = await openDialog();
    await user.click(within(dialog).getByRole("button", { name: "Yes, send $900.00" }));
    expect(await screen.findByText("That payment can't be released right now.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("The held screen behind the dialog", () => {
  it("PD-8.3: Cancel payment and Call us first are still on the page while the dialog is open", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    const cancel = screen.getByRole("button", { name: "Cancel payment" });
    const call = screen.getByRole("link", { name: /Call us first/ });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(dialog.contains(cancel)).toBe(false);
    expect(dialog.contains(call)).toBe(false);
  });

  it("PD-8.3: Cancel payment still cancels while the dialog is open", async () => {
    renderSuspiciousHold();
    await openDialog();
    await user.click(screen.getByRole("button", { name: "Cancel payment" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/cancelled"));
    expect(api.cancelPayment).toHaveBeenCalledWith("pay-1");
  });
});

describe("Focus and name", () => {
  it("PD-8.4: focus moves into the dialog when it opens", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  });

  it("PD-8.4: Escape closes the dialog and returns focus to Release anyway", async () => {
    renderSuspiciousHold();
    const dialog = await openDialog();
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole("button", { name: "Release anyway" })).toHaveFocus());
    expect(router.push).not.toHaveBeenCalled();
  });

  it("PD-8.5: the dialog's accessible name is Are you sure?", async () => {
    renderSuspiciousHold();
    await openDialog();
    expect(screen.getByRole("dialog", { name: "Are you sure?" })).toBeInTheDocument();
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.tsx$/.test(name) ? [full] : [];
  });
}

describe("The app as a whole", () => {
  it("PD-8.6: the dialog's Yes, send is the only filled red Button in the app", () => {
    const src = path.resolve(__dirname, "..");
    const found: string[] = [];
    for (const file of [...sourceFiles(path.join(src, "app")), ...sourceFiles(path.join(src, "components"))]) {
      const source = readFileSync(file, "utf8");
      // The alternative `=>` lets an onClick arrow function sit inside the tag without ending the match.
      for (const match of source.matchAll(/<Button\b(?:[^>]|=>)*>/g)) {
        const tag = match[0];
        const red = /color=["{]+\s*"?red/.test(tag);
        const outlined = /variant=["{]+\s*"?(outline|subtle|light|default|transparent|white)/.test(tag);
        if (red && !outlined) found.push(path.relative(src, file));
      }
    }
    expect(found).toEqual(["components/ConfirmReleaseDialog.tsx"]);
  });

  it("PD-8.7: src/app/confirm-release does not exist", () => {
    expect(existsSync(path.resolve(__dirname, "../app/confirm-release"))).toBe(false);
  });
});

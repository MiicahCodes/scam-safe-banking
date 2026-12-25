import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import HeldPage from "../app/held/page";
import type { MessageCheckResult } from "../types/messageCheck";

// UP-16 and UP-18: the held screen and its confirm dialog say what was actually found.
// "We have no record" is only true when the code is not in our log.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const REAL_CODE_FLAGGED_LINK: MessageCheckResult = { id: "check-1", codeVerdict: "sent", linkVerdict: "flagged", phoneVerdict: "no-numbers" };
const NO_CODE: MessageCheckResult = { id: "check-1", codeVerdict: "no-code", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
const NO_RECORD: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "not-flagged", phoneVerdict: "no-numbers" };
const NO_RECORD_FLAGGED_LINK: MessageCheckResult = { id: "check-1", codeVerdict: "no-record", linkVerdict: "flagged", phoneVerdict: "no-numbers" };

function renderHeld(messageCheckResult: MessageCheckResult) {
  return renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, {
    holdReason: "suspicious-message",
    messageCheckResult,
  });
}

/** Opens the confirm dialog. Its title is "Are you sure?", so the finding is in its text. */
async function openConfirm(messageCheckResult: MessageCheckResult) {
  renderHeld(messageCheckResult);
  await userEvent.setup().click(screen.getByRole("button", { name: "Release anyway" }));
  return within(await screen.findByRole("dialog", { name: "Are you sure?" }));
}

describe("Payment held — what we found", () => {
  it("UP-16: a real code with a flagged link names the link and does not say 'no record'", () => {
    renderHeld(REAL_CODE_FLAGGED_LINK);

    expect(screen.getByText(/link that was flagged as dangerous/)).toBeInTheDocument();
    expect(screen.queryByText(/no record of sending it/)).not.toBeInTheDocument();
  });

  it("UP-16: a message with no code says it has no reference code and does not say 'no record'", () => {
    renderHeld(NO_CODE);

    expect(screen.getByText(/has no reference code/)).toBeInTheDocument();
    expect(screen.queryByText(/no record of sending it/)).not.toBeInTheDocument();
  });

  it("UP-16: a code with no record says we have no record of sending it", () => {
    renderHeld(NO_RECORD);

    expect(
      screen.getByText("You checked a message and we have no record of sending it."),
    ).toBeInTheDocument();
  });

  it("UP-16: a code with no record and a flagged link says both", () => {
    renderHeld(NO_RECORD_FLAGGED_LINK);

    expect(screen.getByText(/we have no record of sending it/)).toBeInTheDocument();
    expect(screen.getByText(/link that was flagged as dangerous/)).toBeInTheDocument();
  });
});

describe("Confirm dialog — what we found", () => {
  it("UP-18: a real code with a flagged link names the link, not a missing record", async () => {
    const dialog = await openConfirm(REAL_CODE_FLAGGED_LINK);
    expect(dialog.getByText(/has a link that was flagged as dangerous/)).toBeInTheDocument();
    expect(dialog.queryByText(/does not match anything we sent you/)).not.toBeInTheDocument();
  });

  it("UP-18: a message with no code says it has no reference code", async () => {
    const dialog = await openConfirm(NO_CODE);
    expect(dialog.getByText(/the message you checked has none/)).toBeInTheDocument();
    expect(dialog.queryByText(/does not match anything we sent you/)).not.toBeInTheDocument();
  });

  it("UP-18: a code with no record says it does not match anything we sent", async () => {
    const dialog = await openConfirm(NO_RECORD);
    expect(dialog.getByText(/does not match anything we sent you/)).toBeInTheDocument();
  });
});

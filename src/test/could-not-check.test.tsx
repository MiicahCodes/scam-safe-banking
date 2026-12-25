import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { checkResult, failed, ok } from "./apiFixtures";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";

// PD-12.4 and PD-12.5: the buttons on a result where a check could not be made.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
const user = userEvent.setup();

const CODE = "HBL-2026-0892";
const MESSAGE = "Your statement is ready";

beforeEach(() => {
  vi.mocked(api.checkMessage).mockReset();
});

async function showCouldNotCheck() {
  vi.mocked(api.checkMessage).mockResolvedValue(ok({ check: checkResult({ linkVerdict: "could-not-check" }) }));
  renderScreen(<CheckPage />);
  await user.type(screen.getByLabelText("Reference code"), CODE);
  await user.type(screen.getByLabelText("The message"), MESSAGE);
  await user.click(screen.getByRole("button", { name: "Check this message" }));
  await screen.findByText("We couldn't finish every check");
}

describe("PD-12.4: the buttons", () => {
  it("PD-12.4: 'Call us: 1-800-555-0199' is the primary tel: button", async () => {
    await showCouldNotCheck();
    const call = screen.getByRole("link", { name: `Call us: ${BANK_PHONE_NUMBER}` });
    expect(call).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(call).toHaveAttribute("data-variant", "filled");
  });

  it("PD-12.4: 'Try again' is an outline button", async () => {
    await showCouldNotCheck();
    expect(screen.getByRole("button", { name: "Try again" })).toHaveAttribute("data-variant", "outline");
  });

  it("PD-12.4: a result that checked everything has no 'Try again'", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue(ok({ check: checkResult() }));
    renderScreen(<CheckPage />);
    await user.type(screen.getByLabelText("The message"), MESSAGE);
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("What we found");
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });
});

describe("PD-12.5: Try again", () => {
  it("PD-12.5: runs the check again with the same code and message", async () => {
    await showCouldNotCheck();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(api.checkMessage).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.checkMessage).mock.calls[1]).toEqual([CODE, MESSAGE]);
    expect(vi.mocked(api.checkMessage).mock.calls[0]).toEqual([CODE, MESSAGE]);
  });

  it("PD-12.5: shows the new result when the services are back", async () => {
    await showCouldNotCheck();
    vi.mocked(api.checkMessage).mockResolvedValue(ok({ check: checkResult({ linkVerdict: "not-flagged" }) }));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("We found this code in our records")).toBeInTheDocument();
    expect(screen.queryByText("We couldn't finish every check")).not.toBeInTheDocument();
  });

  it("PD-12.5: when Try again fails, the error shows and the earlier result stays", async () => {
    await showCouldNotCheck();
    vi.mocked(api.checkMessage).mockResolvedValue(failed("We couldn't reach Harborlight. Please try again."));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't reach Harborlight. Please try again.");
    expect(screen.getByText("We couldn't finish every check")).toBeInTheDocument();
  });
});

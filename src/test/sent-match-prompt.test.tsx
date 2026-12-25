import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { answerCheck } from "./apiFixtures";
import { describeSentMatchPrompt } from "../lib/messageFindingText";

// CM-11.10: a code we sent asks whether the message matches the one we sent.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");
const user = userEvent.setup();

const QUESTION = "Does your message match this one?";
const WARNING = "Someone could copy a real reference code onto a different message.";

beforeEach(() => {
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

async function checkMessage(code: string, message: string) {
  if (code) await user.type(screen.getByLabelText("Reference code"), code);
  await user.type(screen.getByLabelText("Paste the message here"), message);
  await user.click(screen.getByRole("button", { name: "Check this message" }));
}

describe("describeSentMatchPrompt", () => {
  it("CM-11.10: returns the question and the copied-code warning", () => {
    expect(describeSentMatchPrompt()).toEqual({ question: QUESTION, warning: WARNING });
  });
});

describe("Check a message — sent match prompt", () => {
  it("CM-11.10: a sent code asks whether the message matches", async () => {
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Your statement is ready");
    expect(await screen.findByText(QUESTION)).toBeInTheDocument();
  });

  it("CM-11.10: the warning is a separate md line below the 'We sent this' text, with an info icon", async () => {
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Your statement is ready");
    const warning = await screen.findByText(WARNING);
    const sentText = screen.getByText(/^We sent this on /);
    expect(warning).not.toBe(sentText);
    expect(warning.getAttribute("data-size")).toBe("md");
    expect(
      sentText.compareDocumentPosition(warning) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(warning.parentElement?.querySelector("svg")).not.toBeNull();
  });

  it("CM-11.10: a code we have no record of shows neither line", async () => {
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-9999", "Pay now");
    await screen.findByText("We have no record of this message.");
    expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();
    expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
  });

  it("CM-11.10: a message with no code shows neither line", async () => {
    renderScreen(<CheckPage />);
    await checkMessage("", "Pay now");
    await screen.findByText(
      "No reference code — real Harborlight messages always include a reference code.",
    );
    expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();
    expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { checkResult, ok } from "./apiFixtures";
import { describeScamKeywords } from "../lib/messageFindingText";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

const PAYMENT_NOTE = "Harborlight will never ask you to pay with gift cards or crypto.";
const RUSH_NOTE = "Harborlight will never rush you to act or to pay.";

async function showResult(scamKeywords: string[] | undefined) {
  vi.mocked(api.checkMessage).mockResolvedValue(ok({ check: checkResult({ scamKeywords }) }));
  const user = userEvent.setup();
  renderScreen(<CheckPage />);
  await user.type(screen.getByLabelText("The message"), "Some message");
  await user.click(screen.getByRole("button", { name: "Check this message" }));
  await screen.findByText("What we found");
}

function expectNote(text: string) {
  const note = screen.getByText(text);
  expect(note.getAttribute("data-size")).toBe("md");
  // PD-11.4: the note is a finding row, and its icon (a gift for gift cards) sits beside the chip.
  expect(note.closest(".mantine-Group-root")?.querySelector("svg")).not.toBeNull();
}

describe("scam word notes on the Check screen", () => {
  beforeEach(() => {
    vi.mocked(api.checkMessage).mockReset();
  });

  for (const word of ["gift card", "crypto", "bitcoin", "itunes"]) {
    it(`CM-15.4: ${word} shows the payment note with an icon and 18px text, and not the rush note`, async () => {
      await showResult([word]);
      expectNote(PAYMENT_NOTE);
      expect(screen.queryByText(RUSH_NOTE)).toBeNull();
    });
  }

  for (const word of ["urgent", "emergency"]) {
    it(`CM-15.5: ${word} shows the rush note with an icon and 18px text, and not the payment note`, async () => {
      await showResult([word]);
      expectNote(RUSH_NOTE);
      expect(screen.queryByText(PAYMENT_NOTE)).toBeNull();
    });
  }

  it("CM-15.4: words of both kinds show both notes", async () => {
    await showResult(["crypto", "urgent"]);
    expectNote(PAYMENT_NOTE);
    expectNote(RUSH_NOTE);
  });

  it("CM-15.6: an empty list shows no note", async () => {
    await showResult([]);
    expect(screen.queryByText(PAYMENT_NOTE)).toBeNull();
    expect(screen.queryByText(RUSH_NOTE)).toBeNull();
  });

  it("CM-15.6: a result without the field shows no note", async () => {
    await showResult(undefined);
    expect(screen.queryByText(PAYMENT_NOTE)).toBeNull();
    expect(screen.queryByText(RUSH_NOTE)).toBeNull();
  });

  it("CM-15.6: describeScamKeywords gives nothing for an empty list", () => {
    expect(describeScamKeywords([])).toEqual([]);
  });

  it("CM-15.4 and CM-15.5: describeScamKeywords gives the two notes with their kind", () => {
    expect(describeScamKeywords(["itunes", "emergency"])).toEqual([
      { kind: "payment", text: PAYMENT_NOTE },
      { kind: "rushing", text: RUSH_NOTE },
    ]);
  });

  it("CM-15.8: no rendered note contains the word scam", async () => {
    await showResult(["gift card", "urgent"]);
    for (const text of [PAYMENT_NOTE, RUSH_NOTE]) expect(screen.getByText(text).textContent).not.toMatch(/scam/i);
  });
});

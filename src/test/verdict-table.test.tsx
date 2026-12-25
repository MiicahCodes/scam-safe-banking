import { beforeEach, describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { checkResult, ok } from "./apiFixtures";
import {
  LINK_FINDINGS,
  PHONE_FINDINGS,
  describeLinkVerdict,
  describePhoneVerdict,
} from "../lib/messageFindingText";
import type { CodeVerdict, LinkVerdict, PhoneVerdict } from "../types/messageCheck";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

const LINKS: LinkVerdict[] = ["flagged", "not-flagged", "could-not-check", "no-links"];
const PHONES: PhoneVerdict[] = ["reported", "not-found", "could-not-check", "no-numbers"];
const CODES: CodeVerdict[] = ["sent", "no-record", "no-code"];

describe("CM-11.12: one table for link and phone findings", () => {
  const tables = [
    ["link", LINK_FINDINGS, "no-links", describeLinkVerdict],
    ["phone", PHONE_FINDINGS, "no-numbers", describePhoneVerdict],
  ] as const;

  for (const [name, table, emptyKey, describe_] of tables) {
    for (const [verdict, finding] of Object.entries(table)) {
      if (verdict === emptyKey) {
        it(`CM-11.12: ${name} ${verdict} has no finding`, () => {
          expect(finding).toBeNull();
        });
        continue;
      }
      it(`CM-11.12: ${name} ${verdict} has a label, a tone and a sentence`, () => {
        expect(finding?.label).toBeTruthy();
        expect(finding?.tone).toBeTruthy();
        expect(finding?.sentence).toBeTruthy();
      });
      it(`CM-11.12: ${name} ${verdict} sentence is what the describe function returns`, () => {
        // The describe function takes a verdict of its own kind; the cast only picks the right one.
        expect((describe_ as (v: string) => string | null)(verdict)).toBe(finding?.sentence);
      });
    }
  }

  it("CM-11.12: a flagged link uses the danger tone", () => {
    expect(LINK_FINDINGS.flagged?.tone).toBe("danger");
  });
});

/** The finding row (icon, chip, sentence) around a chip label. */
function rowOf(label: string): HTMLElement {
  const row = screen.getByText(label).closest<HTMLElement>(".mantine-Group-root");
  if (!row) throw new Error(`No finding row around ${label}`);
  return row;
}

describe("CM-11.11 and CM-11.9: icons in the rendered result", () => {
  const user = userEvent.setup();
  beforeEach(() => {
    vi.mocked(api.checkMessage).mockReset();
  });

  async function renderResult(codeVerdict: CodeVerdict, linkVerdict: LinkVerdict, phoneVerdict: PhoneVerdict) {
    vi.mocked(api.checkMessage).mockResolvedValue(
      ok({ check: checkResult({ codeVerdict, linkVerdict, phoneVerdict }) }),
    );
    renderScreen(<CheckPage />);
    await user.type(screen.getByLabelText("The message"), "Some message");
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    const heading = await screen.findByText("What we found");
    // The panel is the closest ancestor that holds the whole result, not the sample/form panels.
    return heading.closest(".mantine-Paper-root") as HTMLElement;
  }

  for (const code of CODES) {
    for (const link of LINKS) {
      for (const phone of PHONES) {
        it(`CM-11.11: no check mark for code ${code}, link ${link}, phone ${phone}`, async () => {
          const panel = await renderResult(code, link, phone);
          expect(panel.querySelector(".tabler-icon-circle-check")).toBeNull();
          expect(panel.querySelector(".tabler-icon-check")).toBeNull();
        });
      }
    }
  }

  // PD-11.4 supersedes the info-icon clause of CM-11.11: the icon now belongs to the row and depends on
  // the kind of finding (link, phone), and the chip carries no icon of its own.
  it("CM-11.11 (superseded by PD-11.4): a link with no dangerous links detected has a link icon, not an info icon", async () => {
    const panel = await renderResult("sent", "not-flagged", "no-numbers");
    const row = rowOf("No dangerous links detected");
    expect(row.querySelector(".tabler-icon-link")).not.toBeNull();
    expect(panel.querySelector(".tabler-icon-info-circle")).toBeNull();
    expect(panel.querySelector(".tabler-icon-circle-check")).toBeNull();
  });

  it("CM-11.11 (superseded by PD-11.4): a number not found in reports has a phone icon, not an info icon", async () => {
    const panel = await renderResult("sent", "no-links", "not-found");
    const row = rowOf("Number not found in reports");
    expect(row.querySelector(".tabler-icon-phone")).not.toBeNull();
    expect(panel.querySelector(".tabler-icon-info-circle")).toBeNull();
  });

  for (const link of LINKS.filter((l) => l !== "no-links")) {
    it(`CM-11.9: link ${link} shows an icon and a text label`, async () => {
      await renderResult("sent", link, "no-numbers");
      // The icon sits in the finding row beside the chip (PD-11.2); the link chip is the last one.
      const badges = document.querySelectorAll(".mantine-Badge-root");
      const linkBadge = badges[badges.length - 1];
      expect(linkBadge.textContent?.trim()).toBeTruthy();
      expect(linkBadge.closest(".mantine-Group-root")?.querySelector("svg")).not.toBeNull();
    });
  }

  for (const phone of PHONES.filter((p) => p !== "no-numbers")) {
    it(`CM-11.9: phone ${phone} shows an icon and a text label`, async () => {
      await renderResult("sent", "no-links", phone);
      const badges = document.querySelectorAll(".mantine-Badge-root");
      const phoneBadge = badges[badges.length - 1];
      expect(phoneBadge.textContent?.trim()).toBeTruthy();
      expect(phoneBadge.closest(".mantine-Group-root")?.querySelector("svg")).not.toBeNull();
    });
  }
});

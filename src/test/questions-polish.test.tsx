import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { answerQuestion as answer } from "./answerQuestion";
import { heightInPixels } from "./css";
import QuestionsPage from "../app/questions/page";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { TONES } from "../lib/colors";
import { QUESTIONS } from "../lib/questions";
import type { CurrentPayment } from "../types/payment";

// PD-6: the Questions screen's look (mockups 04 and 05). Where the mockup shows one question at
// a time ("Question 2 of 4", "Next question"), the spec wins: all questions stay on one screen.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

const NEW_PAYEE: CurrentPayment = {
  id: "pay-1",
  payee: "Alex Rivera",
  amountCents: 90_000,
  memo: "",
  isNewPayee: true,
};

const KNOWN_PAYEE: CurrentPayment = {
  id: "pay-2",
  payee: "Dr. Patel",
  amountCents: 15_000,
  memo: "gift card",
  isNewPayee: false,
};

const NEW_PAYEE_REASONS = [{ kind: "new-payee-large-amount" }] as const;
const KNOWN_PAYEE_REASONS = [{ kind: "memo-keyword", keyword: "gift card" }] as const;

function renderNewPayee() {
  return renderScreen(<QuestionsPage />, NEW_PAYEE, { pauseReasons: [...NEW_PAYEE_REASONS] });
}

function bannerOf(title: string): HTMLElement {
  const banner = screen.getByText(title).closest<HTMLElement>('[role="status"], [role="alert"]');
  expect(banner, `a banner holding "${title}"`).not.toBeNull();
  return banner as HTMLElement;
}

/** jsdom turns a hex color into rgb() when it is set on an element, so compare after the same trip. */
function asComputedColor(hex: string): string {
  const probe = document.createElement("div");
  probe.style.backgroundColor = hex;
  return probe.style.backgroundColor;
}

function labelOf(radio: HTMLElement): HTMLElement {
  const label = document.querySelector<HTMLElement>(`label[for="${radio.id}"]`);
  expect(label, `a label for the "${radio.getAttribute("value")}" option`).not.toBeNull();
  return label as HTMLElement;
}

function fontWeightOf(el: HTMLElement): number {
  const raw = getComputedStyle(el).fontWeight;
  if (raw === "bold") return 700;
  return Number(raw) || 400;
}

describe("Questions screen — the paused banner (PD-6.1)", () => {
  it("PD-6.1: shows an amber banner with a hand icon and the title 'We paused this payment'", () => {
    renderNewPayee();
    const banner = bannerOf("We paused this payment");
    expect(banner.querySelector("svg.tabler-icon-hand-stop")).not.toBeNull();
    expect(banner.style.backgroundColor).toBe(asComputedColor(TONES.held.backgroundColor));
  });

  it("PD-6.1: says '$900.00 to someone new' for a new payee", () => {
    renderNewPayee();
    expect(
      within(bannerOf("We paused this payment")).getByText("$900.00 to someone new. A few quick questions first."),
    ).toBeInTheDocument();
  });

  it("PD-6.1: names the payee for a known payee", () => {
    renderScreen(<QuestionsPage />, KNOWN_PAYEE, { pauseReasons: [...KNOWN_PAYEE_REASONS] });
    expect(
      within(bannerOf("We paused this payment")).getByText("$150.00 to Dr. Patel. A few quick questions first."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/someone new/)).not.toBeInTheDocument();
  });
});

describe("Questions screen — progress (PD-6.2)", () => {
  const count = QUESTIONS.length;

  it("PD-6.2: starts at '0 of <question count> answered' with 'A quick check' on the right", () => {
    renderNewPayee();
    expect(screen.getByText(`0 of ${count} answered`)).toBeInTheDocument();
    expect(screen.getByText("A quick check")).toBeInTheDocument();
  });

  it("PD-6.2: updates to '1 of <question count> answered' after one answer", async () => {
    renderNewPayee();
    await answer(1, "No");
    expect(screen.getByText(`1 of ${count} answered`)).toBeInTheDocument();
    expect(screen.queryByText(`0 of ${count} answered`)).not.toBeInTheDocument();
  });

  it("PD-6.2: changing an answer does not count it twice", async () => {
    renderNewPayee();
    await answer(1, "No");
    await answer(1, "Yes");
    expect(screen.getByText(`1 of ${count} answered`)).toBeInTheDocument();
  });

  it("PD-6.2: the progress bar has the matching value", async () => {
    renderNewPayee();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    await answer(0, "No");
    await answer(1, "No");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", String((2 / count) * 100));
  });
});

describe("Questions screen — one screen, one Continue (PD-6.3)", () => {
  it("PD-6.3: shows every question at once with one Continue and no 'Next question' button", () => {
    renderNewPayee();
    expect(screen.getAllByRole("radiogroup")).toHaveLength(QUESTIONS.length);
    for (const question of QUESTIONS) expect(screen.getByText(question.text)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Continue" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /next question/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Question \d+ of \d+/)).not.toBeInTheDocument();
  });
});

describe("Questions screen — Yes and No options (PD-6.4)", () => {
  it("PD-6.4: the chosen option is a checked radio with a bold label, and the other is not bold", async () => {
    renderNewPayee();
    await answer(1, "No");
    const group = screen.getAllByRole("radiogroup")[1];
    const no = within(group).getByRole("radio", { name: "No" });
    const yes = within(group).getByRole("radio", { name: "Yes" });
    expect(no).toBeChecked();
    expect(yes).not.toBeChecked();
    expect(fontWeightOf(labelOf(no))).toBeGreaterThanOrEqual(600);
    expect(fontWeightOf(labelOf(yes))).toBeLessThan(600);
  });

  it("PD-6.4: the bold label moves with the choice", async () => {
    renderNewPayee();
    await answer(2, "Yes");
    await answer(2, "No");
    const group = screen.getAllByRole("radiogroup")[2];
    expect(fontWeightOf(labelOf(within(group).getByRole("radio", { name: "Yes" })))).toBeLessThan(600);
    expect(fontWeightOf(labelOf(within(group).getByRole("radio", { name: "No" })))).toBeGreaterThanOrEqual(600);
  });

  it("PD-6.4: every option is at least 44px tall", () => {
    renderNewPayee();
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(QUESTIONS.length * 2);
    for (const radio of radios) {
      expect(heightInPixels(labelOf(radio).style.minHeight)).toBeGreaterThanOrEqual(44);
    }
  });
});

describe("Questions screen — reasons and notes stay (PD-6.5)", () => {
  it("PD-6.5: still shows 'Why we're asking' with the reason", () => {
    renderNewPayee();
    expect(screen.getByText("Why we're asking")).toBeInTheDocument();
    expect(screen.getByText("You're paying someone new, and the amount is $500 or more.")).toBeInTheDocument();
  });

  it("PD-6.5: still shows the memo-word reason for a known payee", () => {
    renderScreen(<QuestionsPage />, KNOWN_PAYEE, { pauseReasons: [...KNOWN_PAYEE_REASONS] });
    expect(screen.getByText('The note mentions "gift card".')).toBeInTheDocument();
  });

  it("PD-6.5: still shows the SS-16 answer note after Yes to the gift card question", async () => {
    renderNewPayee();
    await answer(3, "Yes");
    const note = await screen.findByText(
      "No real bank, government office, or company asks to be paid with gift cards or crypto.",
    );
    expect(note.closest("[data-testid='answer-note']")).not.toBeNull();
  });
});

describe("Questions screen — 'Got a message about it?' (PD-6.6)", () => {
  it("PD-6.6: shows no such box before Yes, or after No", async () => {
    renderNewPayee();
    expect(screen.queryByText("Got a message about it?")).not.toBeInTheDocument();
    await answer(0, "No");
    expect(screen.queryByText("Got a message about it?")).not.toBeInTheDocument();
  });

  it("PD-6.6: Yes shows the box with its title, its line, and a shield icon", async () => {
    renderNewPayee();
    await answer(0, "Yes");
    const title = screen.getByText("Got a message about it?");
    const box = title.closest<HTMLElement>('[role="status"], [data-testid="message-offer"]');
    expect(box, "the box holding the title").not.toBeNull();
    expect(within(box as HTMLElement).getByText("Paste it and we'll check it before you go on.")).toBeInTheDocument();
    expect(box?.querySelector("svg.tabler-icon-shield-check, svg.tabler-icon-shield")).not.toBeNull();
    expect(box?.style.backgroundColor).toBe(asComputedColor(TONES.teal.backgroundColor));
  });

  it("PD-6.6: the message check form follows the box, inside the first question's card", async () => {
    renderNewPayee();
    await answer(0, "Yes");
    const title = screen.getByText("Got a message about it?");
    const form = screen.getByRole("button", { name: "Check this message" });
    expect(title.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // The card is the nearest ancestor that holds the first question.
    let card: HTMLElement | null = title.parentElement;
    while (card && !within(card).queryByText(QUESTIONS[0].text)) card = card.parentElement;
    expect(card, "a card holding the first question").not.toBeNull();
    expect(within(card as HTMLElement).getByRole("button", { name: "Check this message" })).toBeInTheDocument();
    expect(within(card as HTMLElement).queryByText(QUESTIONS[1].text)).not.toBeInTheDocument();
  });

  it("PD-6.6: the old offer text is gone", async () => {
    renderNewPayee();
    await answer(0, "Yes");
    expect(screen.queryByText("Would you like to check if that message came from us?")).not.toBeInTheDocument();
  });
});

describe("Questions screen — 'Talk to us' link (PD-6.7)", () => {
  it("PD-6.7: shows 'Talk to us: <number>' as a tel: link with a phone icon", () => {
    renderNewPayee();
    const link = screen.getByRole("link", { name: `Talk to us: ${BANK_PHONE_NUMBER}` });
    expect(link).toHaveAttribute("href", BANK_PHONE_HREF);
    expect(link.querySelector("svg.tabler-icon-phone")).not.toBeNull();
  });

  it("PD-6.7: the link is at least 44px tall and sits under the card, not inside it", () => {
    renderNewPayee();
    const link = screen.getByRole("link", { name: `Talk to us: ${BANK_PHONE_NUMBER}` });
    const height = Math.max(heightInPixels(link.style.minHeight), heightInPixels(link.style.height));
    expect(height).toBeGreaterThanOrEqual(44);

    const continueButton = screen.getByRole("button", { name: "Continue" });
    expect(continueButton.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(continueButton.closest(".mantine-Paper-root")?.contains(link) ?? false).toBe(false);
  });
});

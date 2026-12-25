import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { CallUsCard } from "../components/CallUsCard";
import { BANK_PHONE_HREF, BANK_PHONE_NUMBER } from "../lib/bank";
import { heightInPixels } from "./css";

// UP-15, UP-18, UP-21: every "call the bank" place shows the number and the card note.

describe("CallUsCard", () => {
  it("UP-15: the card shows its title, the bank number, and the back-of-card note", () => {
    renderScreen(<CallUsCard title="Call us" />);

    expect(screen.getByRole("heading", { name: "Call us" })).toBeInTheDocument();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
    expect(screen.getByText("Or use the number on the back of your card.")).toBeInTheDocument();
  });

  it("UP-18: the title can be 'Call us first'", () => {
    renderScreen(<CallUsCard title="Call us first" />);

    expect(screen.getByRole("heading", { name: "Call us first" })).toBeInTheDocument();
  });

  it("SS-13.3: the number in the card is a link that dials the bank", () => {
    renderScreen(<CallUsCard title="Call us" />);

    expect(screen.getByRole("link", { name: BANK_PHONE_NUMBER })).toHaveAttribute("href", BANK_PHONE_HREF);
  });

  it("SS-13.4: the link in the card is at least 44px tall", () => {
    renderScreen(<CallUsCard title="Call us" />);

    const link = screen.getByRole("link", { name: BANK_PHONE_NUMBER });

    expect(heightInPixels(link.style.minHeight), "phone link min-height").toBeGreaterThanOrEqual(44);
  });

  it("UP-21: the plain variant shows the number and note with no heading, for use inside an alert", () => {
    renderScreen(<CallUsCard variant="plain" />);

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("1-800-555-0199")).toBeInTheDocument();
    expect(screen.getByText("Or use the number on the back of your card.")).toBeInTheDocument();
  });
});

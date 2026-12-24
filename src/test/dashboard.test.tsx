import { afterEach, describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import DashboardPage from "../app/page";

// UP-04: the Dashboard has a Send money button and a Check a message card.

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

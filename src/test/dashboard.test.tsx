import { describe, it, expect } from "vitest";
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

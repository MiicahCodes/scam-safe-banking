import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { IconCheck } from "@tabler/icons-react";
import { renderScreen } from "./renderScreen";
import { ResultScreen } from "../components/ResultScreen";

// UP-18a, UP-18b: one component for the end-of-flow screens.

describe("ResultScreen", () => {
  it("UP-18b: shows the title, the message, and a Back to account button", () => {
    renderScreen(
      <ResultScreen
        icon={<IconCheck />}
        iconColor="harbor-navy"
        iconVariant="filled"
        title="Done"
        message="All finished."
      />,
    );

    expect(screen.getByRole("heading", { name: "Done" })).toBeInTheDocument();
    expect(screen.getByText("All finished.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to account" })).toHaveAttribute("href", "/");
  });
});

import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import { YesNoQuestion } from "../components/YesNoQuestion";

// UP-09, UP-12: one component for each scam question.

describe("YesNoQuestion", () => {
  it("UP-09: shows the question with a Yes and a No option", () => {
    renderScreen(<YesNoQuestion text="Is this a test?" value={null} onChange={() => {}} />);

    expect(screen.getByText("Is this a test?")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Yes" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "No" })).not.toBeChecked();
  });

  it("UP-09: shows the chosen answer", () => {
    renderScreen(<YesNoQuestion text="Is this a test?" value="yes" onChange={() => {}} />);

    expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked();
  });

  it("UP-09: tells the page which answer was chosen", async () => {
    const onChange = vi.fn();
    renderScreen(<YesNoQuestion text="Is this a test?" value={null} onChange={onChange} />);

    await userEvent.setup().click(screen.getByText("No"));

    expect(onChange).toHaveBeenCalledWith("no");
  });

  it("UP-12: shows anything placed under the question, such as the inline message check", () => {
    renderScreen(
      <YesNoQuestion text="Is this a test?" value="yes" onChange={() => {}}>
        <p>Inline extra</p>
      </YesNoQuestion>,
    );

    expect(screen.getByText("Inline extra")).toBeInTheDocument();
  });
});

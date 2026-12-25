import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { ApiErrorNote } from "../components/ApiErrorNote";

// SS-10.7: a failed call is explained in words with an icon, never by colour alone.
describe("ApiErrorNote", () => {
  it("SS-10.7: shows the message as an alert with an icon", () => {
    renderScreen(<ApiErrorNote message="We couldn't reach Harborlight. Please try again." />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("We couldn't reach Harborlight. Please try again.");
    expect(alert.querySelector("svg")).not.toBeNull();
  });

  it("SS-10.7: the text is at least 16px", () => {
    renderScreen(<ApiErrorNote message="Something went wrong." />);
    const text = screen.getByText("Something went wrong.");
    expect(text.className).toMatch(/mantine-Text-root/);
    expect(text.getAttribute("data-size")).toBe("md");
  });
});

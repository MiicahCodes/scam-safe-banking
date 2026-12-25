import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { AnswerNote } from "../components/AnswerNote";

// SS-16.4: an icon beside text of at least 18px.
describe("AnswerNote", () => {
  it("SS-16.4: shows the text with an icon beside it", () => {
    renderScreen(<AnswerNote text="Take your time." />);
    const note = screen.getByTestId("answer-note");
    expect(note).toHaveTextContent("Take your time.");
    expect(note.querySelector("svg")).not.toBeNull();
  });

  it("SS-16.4: the text is size md (18px) or larger", () => {
    renderScreen(<AnswerNote text="Take your time." />);
    const size = screen.getByText("Take your time.").getAttribute("data-size");
    expect(["md", "lg", "xl"]).toContain(size);
  });
});

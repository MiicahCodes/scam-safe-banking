import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/** Taps Yes or No on one of the scam questions, counting from 0 in the order shown. */
export async function answerQuestion(questionIndex: number, value: "Yes" | "No") {
  const group = screen.getAllByRole("radiogroup")[questionIndex];
  await userEvent.setup().click(within(group).getByText(value));
}

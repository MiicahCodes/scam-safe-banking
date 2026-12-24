import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/** Steps for the Send money form, shared by the tests that fill it in. */
export async function choosePayee(name: string) {
  const user = userEvent.setup();
  // Mantine's Select labels both its input and its option list, so take the input.
  await user.click(screen.getAllByLabelText("Who are you paying?")[0]);
  await user.click(await screen.findByRole("option", { name }));
}

export async function typeAmount(amount: string) {
  await userEvent.setup().type(screen.getByLabelText("Amount"), amount);
}

export async function submitSendForm() {
  await userEvent.setup().click(screen.getByRole("button", { name: "Continue" }));
}

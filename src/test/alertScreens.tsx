import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";
import CheckPage from "../app/check/page";

// The screens that show an amber alert. Tests that mock next/navigation can render each one.

/** Renders each screen that shows an amber alert and returns its container. */
export const ALERT_SCREENS: { name: string; render: () => Promise<HTMLElement> }[] = [
  {
    name: "held",
    render: async () =>
      renderScreen(<HeldPage />, NEW_PAYEE_PAYMENT, { holdReason: "questions" }).container,
  },
  {
    name: "confirm-release",
    render: async () =>
      renderScreen(<ConfirmReleasePage />, NEW_PAYEE_PAYMENT, { holdReason: "suspicious-message" })
        .container,
  },
  {
    name: "check result (warning)",
    render: async () => {
      const user = userEvent.setup();
      const { container } = renderScreen(<CheckPage />);
      await user.type(screen.getByLabelText("Paste the message here"), "Pay now");
      await user.click(screen.getByRole("button", { name: "Check this message" }));
      await screen.findByText("This message shows warning signs");
      return container;
    },
  },
];

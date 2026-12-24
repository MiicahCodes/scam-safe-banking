import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { theme } from "../app/theme";
import { PrototypeProvider } from "../lib/prototypeState";
import type { CurrentPayment } from "../types/payment";

/**
 * Renders one screen inside the real theme and the real shared prototype state.
 * Pass a payment to start with one in progress, as if the Send money form had run.
 */
export function renderScreen(screen: ReactElement, payment: CurrentPayment | null = null) {
  return render(
    <MantineProvider theme={theme}>
      <PrototypeProvider initialPayment={payment}>{screen}</PrototypeProvider>
    </MantineProvider>,
  );
}

export const NEW_PAYEE_PAYMENT: CurrentPayment = {
  payee: "Alex Rivera",
  amountCents: 60_000,
  memo: "",
  isNewPayee: true,
};

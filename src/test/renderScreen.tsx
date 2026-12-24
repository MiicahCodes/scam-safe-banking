import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { cssVariablesResolver, theme } from "../app/theme";
import { PrototypeProvider } from "../lib/prototypeState";
import type { CurrentPayment } from "../types/payment";

/**
 * Renders one screen inside the real theme and the real shared prototype state.
 * Pass a payment to start with one in progress, as if the Send money form had run.
 */
export function renderScreen(screen: ReactElement, payment: CurrentPayment | null = null) {
  const wrap = (ui: ReactElement) => (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver}>
      <PrototypeProvider initialPayment={payment}>{ui}</PrototypeProvider>
    </MantineProvider>
  );
  const result = render(wrap(screen));

  return {
    ...result,
    /** Swaps the screen while keeping the same shared state, like moving between pages. */
    showScreen: (next: ReactElement) => result.rerender(wrap(next)),
  };
}

export const NEW_PAYEE_PAYMENT: CurrentPayment = {
  payee: "Alex Rivera",
  amountCents: 60_000,
  memo: "",
  isNewPayee: true,
};

import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { cssVariablesResolver, theme } from "../app/theme";
import { PrototypeProvider } from "../lib/prototypeState";
import type { CurrentPayment, HoldReason, PauseReason, PaymentStatus } from "../types/payment";
import type { MessageCheckResult } from "../types/messageCheck";

interface RenderOptions {
  /** Start with a payment in progress, as if the Send money form had run. */
  payment?: CurrentPayment | null;
  /** Start on a held payment, as if the scam questions had held it. */
  holdReason?: HoldReason;
  /** Start with a message already checked, as if the check had run. */
  messageCheckResult?: MessageCheckResult | null;
  /** Start with a payment already held. */
  paymentStatus?: PaymentStatus;
  /** Start with the pause reasons the server gave. */
  pauseReasons?: PauseReason[];
}

/**
 * Renders one screen inside the real theme and the real shared prototype state.
 * Mantine's test mode turns off transitions and portals so dropdowns work in jsdom.
 */
export function renderScreen(screen: ReactElement, payment: CurrentPayment | null = null, options: RenderOptions = {}) {
  const wrap = (ui: ReactElement) => (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} env="test">
      <PrototypeProvider
        initialPayment={options.payment ?? payment}
        initialHoldReason={options.holdReason ?? null}
        initialMessageCheckResult={options.messageCheckResult ?? null}
        initialPaymentStatus={options.paymentStatus ?? "none"}
        initialPauseReasons={options.pauseReasons ?? []}
      >
        {ui}
      </PrototypeProvider>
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
  id: "pay-1",
  payee: "Alex Rivera",
  amountCents: 60_000,
  memo: "",
  isNewPayee: true,
};

import { useState } from "react";
import { resetDemo } from "./api";
import { usePrototype } from "./prototypeState";

/** Puts the demo back to its starting data. A failed reset changes nothing on screen. */
export function useResetDemo(onDone: () => void) {
  const { clearPayment } = usePrototype();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reset() {
    if (busy) return;
    setError(null);
    setBusy(true);
    const result = await resetDemo();
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    clearPayment();
    onDone();
  }

  return { reset, busy, error };
}

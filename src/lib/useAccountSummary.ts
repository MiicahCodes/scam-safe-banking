import { useEffect, useState } from "react";
import { getAccount } from "./api";
import type { AccountSummary } from "../types/api";

interface SummaryState {
  summary: AccountSummary | null;
  loading: boolean;
  error: string | null;
}

/** The account summary from the server: balance, saved payees, and recent payments. */
export function useAccountSummary() {
  const [state, setState] = useState<SummaryState>({ summary: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    getAccount().then((result) => {
      if (stale) return;
      setState(
        result.ok
          ? { summary: result.data, loading: false, error: null }
          : { summary: null, loading: false, error: result.message },
      );
    });
    return () => {
      stale = true;
    };
  }, [attempt]);

  function reload() {
    setState((current) => ({ ...current, loading: true, error: null }));
    setAttempt((count) => count + 1);
  }

  return { ...state, reload };
}

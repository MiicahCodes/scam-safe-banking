import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import QuestionsPage from "../app/questions/page";
import HeldPage from "../app/held/page";
import ConfirmReleasePage from "../app/confirm-release/page";

// UP-08c: these three screens send the user back to /send when no payment is in progress.

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const GUARDED_SCREENS = [
  { name: "/questions", Screen: QuestionsPage },
  { name: "/held", Screen: HeldPage },
  { name: "/confirm-release", Screen: ConfirmReleasePage },
];

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
});

describe("UP-08c: screens that need a payment in progress", () => {
  for (const { name, Screen } of GUARDED_SCREENS) {
    it(`UP-08c: ${name} redirects to /send when there is no payment in progress`, () => {
      renderScreen(<Screen />);

      expect(router.replace).toHaveBeenCalledWith("/send");
    });

    it(`UP-08c: ${name} stays put when a payment is in progress`, () => {
      renderScreen(<Screen />, NEW_PAYEE_PAYMENT);

      expect(router.replace).not.toHaveBeenCalled();
    });
  }
});

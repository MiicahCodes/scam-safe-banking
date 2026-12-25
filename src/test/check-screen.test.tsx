import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { BANK_PHONE_NUMBER } from "../lib/bank";
import { SEEDED_BAD_URL } from "../lib/prototypeData";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import * as fakeDecisions from "../lib/fakeDecisions";

// UP-19 to UP-22: what the Check a message screen shows for each result.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

vi.mock("@/lib/api");
vi.mock("@/lib/fakeDecisions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/fakeDecisions")>();
  return { ...actual, fakeMessageCheck: vi.fn(actual.fakeMessageCheck) };
});

const user = userEvent.setup();

async function checkMessage(code: string, message: string) {
  if (code) await user.type(screen.getByLabelText("Reference code"), code);
  await user.type(screen.getByLabelText("Paste the message here"), message);
  await user.click(screen.getByRole("button", { name: "Check this message" }));
}

describe("Check a message — code results", () => {
  it("UP-19: a code we sent shows 'We sent this' with the date and subject", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-0892", "Your statement is ready");

    expect(await screen.findByText("We sent this")).toBeInTheDocument();
    expect(
      screen.getByText("We sent this on November 1, 2026: “Your statement is ready”"),
    ).toBeInTheDocument();
  });

  it("UP-19: a code we have no record of says so", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-9999", "Pay now");

    expect(await screen.findByText("We have no record of this message.")).toBeInTheDocument();
  });

  it("UP-19: a message with no code says real messages always include one", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("", "Pay now");

    expect(
      await screen.findByText("No reference code — real Harborlight messages always include one."),
    ).toBeInTheDocument();
  });

  it("UP-19: a flagged link is named, even when the code is one we sent", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-0892", `Click ${SEEDED_BAD_URL}`);

    expect(await screen.findByText("Dangerous link found")).toBeInTheDocument();
    expect(screen.getByText("We sent this")).toBeInTheDocument();
  });
});

describe("Check a message — empty and warning states", () => {
  it("UP-20: no message text shows an error and no result", async () => {
    renderScreen(<CheckPage />);

    await user.click(screen.getByRole("button", { name: "Check this message" }));

    expect(screen.getByText("Please paste the message you want to check.")).toBeInTheDocument();
    expect(screen.queryByText("What we found")).not.toBeInTheDocument();
  });

  it("UP-21: a suspicious result shows the warning with the bank number", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-9999", "Pay now");

    expect(await screen.findByText("This message shows warning signs")).toBeInTheDocument();
    expect(screen.getByText(BANK_PHONE_NUMBER)).toBeInTheDocument();
  });

  it("UP-22: a clean result shows the call us note and no warning", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-0892", "Your statement is ready");

    expect(
      await screen.findByText(
        `If something still doesn't feel right, call us on ${BANK_PHONE_NUMBER}.`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("This message shows warning signs")).not.toBeInTheDocument();
  });
});

describe("Check a message — held payment", () => {
  it("UP-21: a suspicious result offers to cancel the payment while one is held", async () => {
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { paymentStatus: "held" });

    await checkMessage("HBL-2026-9999", "Pay now");

    expect(await screen.findByRole("button", { name: "Cancel my held payment" })).toBeInTheDocument();
  });

  it("UP-21: it does not offer to cancel when no payment is held", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-9999", "Pay now");
    await screen.findByText("This message shows warning signs");

    expect(screen.queryByRole("button", { name: "Cancel my held payment" })).not.toBeInTheDocument();
  });
});

describe("Check a message — still the prototype check", () => {
  it("SS-10.10: checking a message uses fakeMessageCheck and makes no API call", async () => {
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Your statement is ready");
    await screen.findByText("We sent this");
    expect(fakeDecisions.fakeMessageCheck).toHaveBeenCalledWith("HBL-2026-0892", "Your statement is ready");
    for (const call of Object.values(vi.mocked(api))) {
      if (vi.isMockFunction(call)) expect(call).not.toHaveBeenCalled();
    }
  });
});

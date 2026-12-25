import { beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen, NEW_PAYEE_PAYMENT } from "./renderScreen";
import { BANK_PHONE_NUMBER } from "../lib/bank";
import CheckPage from "../app/check/page";
import * as api from "../lib/api";
import { BAD_URL, answerCheck, checkResult, failed, ok, paymentView } from "./apiFixtures";
import type { CodeVerdict, LinkVerdict, PhoneVerdict } from "../types/messageCheck";

// UP-19 to UP-22 and CM-11: what the Check a message screen shows for each result.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api");

const user = userEvent.setup();

beforeEach(() => {
  vi.mocked(api.checkMessage).mockImplementation(async (code, message) => answerCheck(code, message));
});

async function checkMessage(code: string, message: string) {
  if (code) await user.type(screen.getByLabelText("Reference code"), code);
  await user.type(screen.getByLabelText("The message"), message);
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
      await screen.findByText(
        "No reference code — real Harborlight messages always include a reference code.",
      ),
    ).toBeInTheDocument();
  });

  it("UP-19: a flagged link is named, even when the code is one we sent", async () => {
    renderScreen(<CheckPage />);

    await checkMessage("HBL-2026-0892", `Click ${BAD_URL}`);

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
    expect(screen.getByRole("link", { name: `Call us: ${BANK_PHONE_NUMBER}` })).toBeInTheDocument();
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


function mockCheck(overrides: Parameters<typeof checkResult>[0]) {
  vi.mocked(api.checkMessage).mockResolvedValue(ok({ check: checkResult(overrides) }));
}

describe("Check a message — sending the check", () => {
  it("CM-11.1: choosing Check this message sends the code and text, shows loading, then the result", async () => {
    let finish: (value: Awaited<ReturnType<typeof api.checkMessage>>) => void = () => {};
    vi.mocked(api.checkMessage).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Your statement is ready");
    expect(api.checkMessage).toHaveBeenCalledWith("HBL-2026-0892", "Your statement is ready");
    const button = screen.getByRole("button", { name: /Check this message/ });
    expect(button).toHaveAttribute("data-loading", "true");
    expect(screen.queryByText("What we found")).not.toBeInTheDocument();
    finish(ok({ check: checkResult() }));
    expect(await screen.findByText("What we found")).toBeInTheDocument();
    await waitFor(() => expect(button).not.toHaveAttribute("data-loading"));
  });

  it("CM-11.2: a failed request shows the error, keeps both fields, and shows no result", async () => {
    vi.mocked(api.checkMessage).mockResolvedValue(failed("We couldn't reach Harborlight. Please try again."));
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Your statement is ready");
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't reach Harborlight. Please try again.");
    expect(screen.getByLabelText("Reference code")).toHaveValue("HBL-2026-0892");
    expect(screen.getByLabelText("The message")).toHaveValue("Your statement is ready");
    expect(screen.queryByText("What we found")).not.toBeInTheDocument();
  });

  it("CM-11.2: a later successful check clears the error", async () => {
    vi.mocked(api.checkMessage).mockResolvedValueOnce(failed("Down."));
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Your statement is ready");
    await screen.findByText("Down.");
    mockCheck({});
    await user.click(screen.getByRole("button", { name: "Check this message" }));
    await screen.findByText("What we found");
    expect(screen.queryByText("Down.")).not.toBeInTheDocument();
  });
});

const CODE_ROWS: { verdict: CodeVerdict; text: RegExp }[] = [
  { verdict: "sent", text: /We sent this/ },
  { verdict: "no-record", text: /We have no record of this message\./ },
  { verdict: "no-code", text: /real Harborlight messages always include a reference code/i },
];
const LINK_ROWS: { verdict: LinkVerdict; text: RegExp | null }[] = [
  { verdict: "flagged", text: /flagged as dangerous/ },
  { verdict: "not-flagged", text: /no dangerous links were detected.*does not mean the message is safe/i },
  { verdict: "could-not-check", text: /don't open them until you're sure/i },
  { verdict: "no-links", text: null },
];
const PHONE_ROWS: { verdict: PhoneVerdict; text: RegExp | null }[] = [
  { verdict: "reported", text: /reported by other people.*not verified/i },
  {
    verdict: "not-found",
    text: /not found in the FCC[’']s unwanted call reports.*does not mean it is safe/i,
  },
  { verdict: "could-not-check", text: /don't call them until you're sure/i },
  { verdict: "no-numbers", text: null },
];

describe("Check a message — wording for each verdict", () => {
  for (const { verdict, text } of CODE_ROWS) {
    it(`CM-11.3: code verdict ${verdict} is described`, async () => {
      mockCheck({ codeVerdict: verdict, sentAt: undefined, subject: undefined });
      renderScreen(<CheckPage />);
      await checkMessage("HBL-2026-0892", "Hello");
      await screen.findByText("What we found");
      expect(document.body).toHaveTextContent(text);
    });
  }

  it("CM-11.3: a sent message shows the long date from sentAt and the subject", async () => {
    mockCheck({ sentAt: "2026-12-05T12:00:00.000Z", subject: "Your automatic payment was processed" });
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0901", "Hello");
    await screen.findByText("We sent this");
    expect(document.body).toHaveTextContent("December 5, 2026");
    expect(document.body).toHaveTextContent("Your automatic payment was processed");
  });

  for (const { verdict, text } of LINK_ROWS) {
    it(`CM-11.4: link verdict ${verdict} is described`, async () => {
      mockCheck({ linkVerdict: verdict });
      renderScreen(<CheckPage />);
      await checkMessage("HBL-2026-0892", "Hello");
      await screen.findByText("What we found");
      if (text) expect(document.body).toHaveTextContent(text);
      // Only the result: the sample chip "Dangerous link" says "link".
      else expect(screen.getByText("What we found").closest(".mantine-Paper-root")).not.toHaveTextContent(/link/i);
    });
  }

  for (const { verdict, text } of PHONE_ROWS) {
    it(`CM-11.5: phone verdict ${verdict} is described`, async () => {
      mockCheck({ phoneVerdict: verdict });
      renderScreen(<CheckPage />);
      await checkMessage("HBL-2026-0892", "Hello");
      await screen.findByText("What we found");
      if (text) expect(document.body).toHaveTextContent(text);
      else expect(document.body).not.toHaveTextContent(/unwanted call|reported|until you're sure/i);
    });
  }

  it("CM-11.6: no combination of verdicts says a message, link, or number is safe", async () => {
    for (const code of CODE_ROWS) {
      for (const link of LINK_ROWS) {
        for (const phone of PHONE_ROWS) {
          mockCheck({ codeVerdict: code.verdict, linkVerdict: link.verdict, phoneVerdict: phone.verdict });
          const { unmount } = renderScreen(<CheckPage />);
          fireEvent.change(screen.getByLabelText("The message"), { target: { value: "Hello" } });
          await user.click(screen.getByRole("button", { name: "Check this message" }));
          await screen.findByText("What we found");
          const text = (document.body.textContent ?? "").replace(/does not mean [^.]*?\bsafe\b/gi, "")
            .replace("doesn't make the message safe on its own", "");
          expect(text, `${code.verdict} / ${link.verdict} / ${phone.verdict}`).not.toMatch(/\bsafe\b/i);
          unmount();
        }
      }
    }
  });
});

describe("Check a message — suspicious result", () => {
  it("CM-11.7: a suspicious result shows the warning, Call us, and Cancel my held payment when held", async () => {
    mockCheck({ codeVerdict: "no-record", sentAt: undefined, subject: undefined });
    vi.mocked(api.cancelPayment).mockResolvedValue(ok({ payment: paymentView({ status: "cancelled" }) }));
    renderScreen(<CheckPage />, NEW_PAYEE_PAYMENT, { paymentStatus: "held" });
    await checkMessage("HBL-2026-9999", "Pay now");
    expect(await screen.findByText("This message shows warning signs")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: `Call us: ${BANK_PHONE_NUMBER}` })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel my held payment" })).toBeInTheDocument();
  });

  it("CM-11.7: a flagged link alone is suspicious, and with no held payment there is no cancel button", async () => {
    mockCheck({ linkVerdict: "flagged" });
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Hello");
    expect(await screen.findByText("This message shows warning signs")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: `Call us: ${BANK_PHONE_NUMBER}` })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel my held payment" })).not.toBeInTheDocument();
  });

  it("CM-11.7: a reported phone number alone is not suspicious", async () => {
    mockCheck({ phoneVerdict: "reported" });
    renderScreen(<CheckPage />);
    await checkMessage("HBL-2026-0892", "Hello");
    await screen.findByText("What we found");
    expect(screen.queryByText("This message shows warning signs")).not.toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderScreen } from "./renderScreen";
import { choosePayee, submitSendForm as submit, typeAmount } from "./sendFormSteps";
import { ACCOUNT, failed, ok, paymentView, UNREACHABLE } from "./apiFixtures";
import SendPage from "../app/send/page";
import QuestionsPage from "../app/questions/page";
import * as api from "../lib/api";

// SS-10.3, SS-10.7, SS-11.6, SS-11.7: the Send money form talks to the API, not to the fakes.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api");

const user = userEvent.setup();

// Payees that differ from the prototype's built-in list, so the tests show where the list comes from.
const SUMMARY = {
  ownerName: "Margaret Chen",
  balanceCents: 100_000,
  payees: [
    { id: "p-1", name: "Water Board" },
    { id: "p-2", name: "Mock Gardener" },
  ],
  recentPayments: [],
  demoMode: true,
};

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
  vi.mocked(api.createPayment).mockResolvedValue(
    ok({ payment: paymentView({ status: "sent" }), pauseReasons: [] }),
  );
});

describe("Send money form — payees and balance come from the account summary", () => {
  it("SS-11.6: lists the payees from the summary and 'Someone new'", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
    renderScreen(<SendPage />);
    await user.click(screen.getAllByLabelText("Who are you paying?")[0]);
    expect(await screen.findByRole("option", { name: "Mock Gardener" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Someone new" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Dr. Patel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Corner Deli" })).not.toBeInTheDocument();
  });

  it("SS-11.7: an amount over the summary's balance shows the not enough money error", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("1500");
    await submit();
    expect(
      await screen.findByText("You don't have enough in your account for this payment."),
    ).toBeInTheDocument();
    expect(api.createPayment).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("SS-11.7: an amount within the summary's balance is sent to the API", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(ok(SUMMARY));
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("999");
    await submit();
    await waitFor(() => expect(api.createPayment).toHaveBeenCalled());
  });
});

describe("Send money form — createPayment", () => {
  it("SS-10.3: a saved payee is sent by payeeId with the amount in cents and the memo", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Dr. Patel");
    await typeAmount("89.50");
    await user.type(screen.getByLabelText("What's this payment for?"), "Spring visit");
    await submit();
    await waitFor(() =>
      expect(api.createPayment).toHaveBeenCalledWith({
        payeeId: "dr-patel",
        amountCents: 8_950,
        memo: "Spring visit",
      }),
    );
  });

  it("SS-10.3: 'Someone new' is sent by newPayeeName, trimmed, with no payeeId", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Someone new");
    await user.type(await screen.findByLabelText("Their name"), "  Alex Rivera ");
    await typeAmount("600");
    await submit();
    await waitFor(() => expect(api.createPayment).toHaveBeenCalledTimes(1));
    const body = vi.mocked(api.createPayment).mock.calls[0][0];
    expect(body).toEqual({ newPayeeName: "Alex Rivera", amountCents: 60_000, memo: "" });
    expect(body).not.toHaveProperty("payeeId");
  });

  it("SS-10.3: a sent payment goes to /sent", async () => {
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("40");
    await submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/sent"));
  });

  it("SS-10.3: a paused payment goes to /questions", async () => {
    vi.mocked(api.createPayment).mockResolvedValue(
      ok({ payment: paymentView({ status: "paused" }), pauseReasons: [{ kind: "new-payee-large-amount" }] }),
    );
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("40");
    await submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/questions"));
  });

  it("SS-10.4: the paused payment's id and pause reasons reach the questions screen", async () => {
    vi.mocked(api.createPayment).mockResolvedValue(
      ok({
        payment: paymentView({ id: "server-id-9", payee: "Water Board", status: "paused", isNewPayee: false }),
        pauseReasons: [{ kind: "memo-keyword", keyword: "bitcoin" }],
      }),
    );
    const { showScreen } = renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("40");
    await submit();
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/questions"));
    showScreen(<QuestionsPage />);
    expect(await screen.findByText('The note mentions "bitcoin".')).toBeInTheDocument();
  });
});

describe("Send money form — zero or negative amounts", () => {
  it.each(["0", "-5"])("SS-13.1: an amount of %s shows the greater than zero message", async (amount) => {
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount(amount);
    await submit();
    expect(await screen.findByText("Please enter an amount greater than zero.")).toBeInTheDocument();
    expect(api.createPayment).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe("Send money form — when the API call fails", () => {
  it("SS-10.7: shows the message, does not navigate, and keeps what was entered", async () => {
    vi.mocked(api.createPayment).mockResolvedValue(failed(UNREACHABLE));
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("40");
    await user.type(screen.getByLabelText("What's this payment for?"), "Spring visit");
    await submit();
    expect(await screen.findByText(UNREACHABLE)).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Amount")).toHaveValue("$40");
    expect(screen.getByLabelText("What's this payment for?")).toHaveValue("Spring visit");
    expect(screen.getAllByLabelText("Who are you paying?")[0]).toHaveValue("Water Board");
  });

  it("SS-10.7: shows the server's message for a refused payment", async () => {
    vi.mocked(api.createPayment).mockResolvedValue(failed("That payee could not be found."));
    renderScreen(<SendPage />);
    await choosePayee("Water Board");
    await typeAmount("40");
    await submit();
    expect(await screen.findByText("That payee could not be found.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});

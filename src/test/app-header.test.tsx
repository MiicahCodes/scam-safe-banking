import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import { renderScreen } from "./renderScreen";
import { ACCOUNT, failed, ok } from "./apiFixtures";
import { AppHeader } from "../components/AppHeader";
import * as api from "../lib/api";

vi.mock("@/lib/api");

beforeEach(() => {
  vi.mocked(api.getAccount).mockResolvedValue(ok(ACCOUNT));
});

describe("AppHeader", () => {
  it("PD-2.1: shows the logo mark, the bank name as a link to the Dashboard, and the initials", async () => {
    const { container } = renderScreen(<AppHeader />);
    const link = screen.getByRole("link", { name: "Harborlight Bank" });
    expect(link).toHaveAttribute("href", "/");
    const mark = container.querySelector("svg.tabler-icon-building-bank");
    expect(mark).not.toBeNull();
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(await screen.findByText("MC")).toBeInTheDocument();
  });

  it("PD-2.4: shows no initials and no placeholder letters while the summary is loading", () => {
    vi.mocked(api.getAccount).mockReturnValue(new Promise(() => {}));
    renderScreen(<AppHeader />);
    expect(screen.queryByText(/^[A-Z]{1,2}$/)).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("PD-2.4: shows no initials and no placeholder letters when the summary fails", async () => {
    vi.mocked(api.getAccount).mockResolvedValue(failed());
    renderScreen(<AppHeader />);
    // Let the rejected summary settle before checking that nothing appeared.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.queryByText(/^[A-Z]{1,2}$/)).toBeNull();
    expect(screen.queryByLabelText("Margaret Chen")).toBeNull();
  });

  it("PD-2.5: the initials circle has the full owner name as its accessible name", async () => {
    renderScreen(<AppHeader />);
    const circle = await screen.findByLabelText("Margaret Chen");
    expect(circle).toHaveTextContent("MC");
  });
});

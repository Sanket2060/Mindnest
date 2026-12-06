// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginCard } from "./login-card";

const mocks = vi.hoisted(() => ({
  signInSocial: vi.fn(),
}));

vi.mock("@/features/auth/client/auth-client", () => ({
  authClient: {
    signIn: { social: mocks.signInSocial },
  },
}));

describe("LoginCard", () => {
  beforeEach(() => {
    mocks.signInSocial.mockReset();
  });

  it("starts Google sign-in with the journal and login callbacks", async () => {
    const user = userEvent.setup();
    mocks.signInSocial.mockResolvedValue({ data: {}, error: null });
    render(<LoginCard />);

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(mocks.signInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/journal",
      errorCallbackURL: "/login",
    });
    expect(
      screen.getByRole("button", { name: "Opening Google…" }),
    ).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Taking you to Google securely",
    );
  });

  it("protects an active guest journal from session replacement", () => {
    render(<LoginCard hasGuestJournal />);

    expect(
      screen.getByRole("heading", {
        name: "Your guest journal is still active",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Account saving coming soon" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("link", { name: "Return to your journal" }),
    ).toHaveAttribute("href", "/journal");
  });

  it("prevents duplicate requests while Google sign-in is pending", () => {
    mocks.signInSocial.mockReturnValue(new Promise(() => undefined));
    render(<LoginCard />);

    const button = screen.getByRole("button", { name: "Continue with Google" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(mocks.signInSocial).toHaveBeenCalledOnce();
  });

  it("shows an error and allows another attempt", async () => {
    const user = userEvent.setup();
    mocks.signInSocial.mockResolvedValue({
      data: null,
      error: { message: "Google sign-in is temporarily unavailable." },
    });
    render(<LoginCard />);

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Google sign-in is temporarily unavailable.",
    );
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled();
  });

  it("displays an unsuccessful callback message", () => {
    render(<LoginCard initialError="Google sign-in was cancelled." />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Google sign-in was cancelled.",
    );
  });

  it("handles a rejected authentication request", async () => {
    const user = userEvent.setup();
    mocks.signInSocial.mockRejectedValue(new Error("Network unavailable."));
    render(<LoginCard />);

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Network unavailable.",
      ),
    );
  });
});

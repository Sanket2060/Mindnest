// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LogoutButton } from "./logout-button";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  useSession: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/features/auth/client/auth-client", () => ({
  authClient: { signOut: mocks.signOut, useSession: mocks.useSession },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
    refresh: mocks.refresh,
  }),
}));

describe("LogoutButton", () => {
  beforeEach(() => {
    mocks.signOut.mockReset();
    mocks.useSession.mockReturnValue({
      data: {
        user: { id: "user-id", isAnonymous: false },
        session: { id: "session-id" },
      },
      isPending: false,
    });
    mocks.replace.mockReset();
    mocks.refresh.mockReset();
  });

  it("signs out and redirects to the login page", async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({ data: {}, error: null });
    render(<LogoutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(mocks.replace).toHaveBeenCalledWith("/login");
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("prevents duplicate sign-out requests", () => {
    mocks.signOut.mockReturnValue(new Promise(() => undefined));
    render(<LogoutButton />);

    const button = screen.getByRole("button", { name: "Sign out" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Signing out" })).toBeDisabled();
  });

  it("keeps the user on the page and reports a sign-out error", async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValue({
      data: null,
      error: { message: "Sign-out service is temporarily unavailable." },
    });
    render(<LogoutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign-out service is temporarily unavailable.",
    );
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
  });

  it("does not show a sign-out action without an authenticated session", () => {
    mocks.useSession.mockReturnValue({ data: null, isPending: false });

    render(<LogoutButton />);

    expect(
      screen.queryByRole("button", { name: "Sign out" }),
    ).not.toBeInTheDocument();
  });

  it("does not show a registered-account logout action for an anonymous session", () => {
    mocks.useSession.mockReturnValue({
      data: {
        user: { id: "anonymous-user", isAnonymous: true },
        session: { id: "anonymous-session" },
      },
      isPending: false,
    });

    render(<LogoutButton />);

    expect(
      screen.queryByRole("button", { name: "Sign out" }),
    ).not.toBeInTheDocument();
  });
});

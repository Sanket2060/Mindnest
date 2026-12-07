// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AuthenticationDialog } from "./authentication-dialog";

const mocks = vi.hoisted(() => ({ signInSocial: vi.fn() }));

vi.mock("@/features/auth/client/auth-client", () => ({
  authClient: { signIn: { social: mocks.signInSocial } },
}));

describe("AuthenticationDialog", () => {
  it("starts Google sign-in with save-resume callbacks", async () => {
    const user = userEvent.setup();
    mocks.signInSocial.mockResolvedValue({ data: {}, error: null });
    render(
      <AuthenticationDialog
        open
        onOpenChangeAction={vi.fn()}
        callbackURL="/journal?save=pending"
        errorCallbackURL="/journal?auth=failed"
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(mocks.signInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/journal?save=pending",
      errorCallbackURL: "/journal?auth=failed",
    });
  });

  it("lets the guest close the dialog without discarding their work", async () => {
    const user = userEvent.setup();
    const onOpenChangeAction = vi.fn();
    render(
      <AuthenticationDialog
        open
        onOpenChangeAction={onOpenChangeAction}
        callbackURL="/journal?save=pending"
        errorCallbackURL="/journal?auth=failed"
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Close sign-in dialog" }),
    );

    expect(onOpenChangeAction).toHaveBeenCalled();
    expect(onOpenChangeAction.mock.calls[0]?.[0]).toBe(false);
  });

  it("uses conversation-specific copy when saving guest chats", () => {
    render(
      <AuthenticationDialog
        open
        onOpenChangeAction={vi.fn()}
        callbackURL="/?conversation=conversation-id"
        errorCallbackURL="/?conversation=conversation-id&auth=failed"
        purpose="conversations"
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "Sign in to save your conversations",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "You can close this window and continue chatting as a guest.",
      ),
    ).toBeInTheDocument();
  });

  it("does not start Google sign-in when account saving is unavailable", async () => {
    const user = userEvent.setup();
    render(
      <AuthenticationDialog
        open
        onOpenChangeAction={vi.fn()}
        callbackURL="/journal?save=pending"
        errorCallbackURL="/journal?auth=failed"
        signInEnabled={false}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "Your journal is still a guest draft",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Account saving coming soon" }),
    );
    expect(mocks.signInSocial).not.toHaveBeenCalled();
  });
});

// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  search: "",
  useSession: vi.fn(),
  signInSocial: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(mocks.search),
}));

vi.mock("@/features/auth/client/auth-client", () => ({
  authClient: {
    useSession: mocks.useSession,
    signIn: { social: mocks.signInSocial },
  },
}));

import { ConversationAccountPrompt } from "./conversation-account-prompt";

function session(isAnonymous: boolean) {
  return {
    data: { user: { id: "user-id", isAnonymous } },
    isPending: false,
  };
}

describe("ConversationAccountPrompt", () => {
  beforeEach(() => {
    mocks.search = "";
    mocks.useSession.mockReset();
    mocks.signInSocial.mockReset();
    mocks.signInSocial.mockResolvedValue({ data: {}, error: null });
  });

  it("stays hidden before a guest has a conversation", () => {
    mocks.useSession.mockReturnValue(session(true));

    render(<ConversationAccountPrompt hasConversations={false} />);

    expect(
      screen.queryByRole("button", { name: "Save with Google" }),
    ).not.toBeInTheDocument();
  });

  it("stays hidden for registered users", () => {
    mocks.useSession.mockReturnValue(session(false));

    render(<ConversationAccountPrompt hasConversations />);

    expect(
      screen.queryByRole("button", { name: "Save with Google" }),
    ).not.toBeInTheDocument();
  });

  it("offers guest account saving and preserves the current conversation", async () => {
    const user = userEvent.setup();
    mocks.search = "conversation=22222222-2222-4222-8222-222222222222";
    mocks.useSession.mockReturnValue(session(true));

    render(<ConversationAccountPrompt hasConversations />);

    await user.click(screen.getByRole("button", { name: "Save with Google" }));
    expect(
      screen.getByRole("heading", {
        name: "Sign in to save your conversations",
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );
    expect(mocks.signInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/?conversation=22222222-2222-4222-8222-222222222222",
      errorCallbackURL:
        "/?conversation=22222222-2222-4222-8222-222222222222&auth=failed",
    });
  });

  it("reopens the dialog after OAuth cancellation without losing the guest chat", () => {
    mocks.search =
      "conversation=22222222-2222-4222-8222-222222222222&auth=failed&error=access_denied";
    mocks.useSession.mockReturnValue(session(true));

    render(<ConversationAccountPrompt hasConversations />);

    expect(
      screen.getByRole("heading", {
        name: "Sign in to save your conversations",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("alert", {
        name: "",
      }),
    ).toHaveTextContent(
      "Google sign-in was cancelled. Your conversations are still available in this guest session.",
    );
  });
});

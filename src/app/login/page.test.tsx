// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from "./page";

const mocks = vi.hoisted(() => ({
  getAuthSessionState: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

vi.mock("@/features/auth/server/session", () => ({
  getAuthSessionState: mocks.getAuthSessionState,
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

describe("LoginPage", () => {
  beforeEach(() => {
    mocks.getAuthSessionState.mockReset();
    mocks.redirect.mockClear();
  });

  it("renders Google-only login for a signed-out visitor", async () => {
    mocks.getAuthSessionState.mockResolvedValue({ kind: "unauthenticated" });

    render(await LoginPage({ searchParams: Promise.resolve({}) }));

    expect(
      screen.getByRole("heading", { name: "Welcome to your journal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Continue without signing in" }),
    ).toHaveAttribute("href", "/journal");
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
  });

  it("redirects an authenticated user to the journal", async () => {
    mocks.getAuthSessionState.mockResolvedValue({
      kind: "registered",
      session: {
        session: { id: "session-id" },
        user: { id: "user-id", isAnonymous: false },
      },
    });

    await expect(
      LoginPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("REDIRECT:/journal");
    expect(mocks.redirect).toHaveBeenCalledWith("/journal");
  });

  it("keeps an anonymous user on the login page without replacing their session", async () => {
    mocks.getAuthSessionState.mockResolvedValue({
      kind: "anonymous",
      session: {
        session: { id: "anonymous-session" },
        user: { id: "anonymous-user", isAnonymous: true },
      },
    });

    render(await LoginPage({ searchParams: Promise.resolve({}) }));

    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", {
        name: "Your guest journal is still active",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Return to your journal" }),
    ).toHaveAttribute("href", "/journal");
  });

  it("shows a friendly OAuth cancellation message", async () => {
    mocks.getAuthSessionState.mockResolvedValue({ kind: "unauthenticated" });

    render(
      await LoginPage({
        searchParams: Promise.resolve({ error: "access_denied" }),
      }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Google sign-in was cancelled",
    );
  });
});

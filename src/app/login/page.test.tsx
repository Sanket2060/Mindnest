// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from "./page";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

vi.mock("@/features/auth/server/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

describe("LoginPage", () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.redirect.mockClear();
  });

  it("renders Google-only login for a signed-out visitor", async () => {
    mocks.getSession.mockResolvedValue(null);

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
    mocks.getSession.mockResolvedValue({
      session: { id: "session-id" },
      user: { id: "user-id" },
    });

    await expect(
      LoginPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("REDIRECT:/journal");
    expect(mocks.redirect).toHaveBeenCalledWith("/journal");
  });

  it("shows a friendly OAuth cancellation message", async () => {
    mocks.getSession.mockResolvedValue(null);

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

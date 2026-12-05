import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import LoginForm from "./login-form";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

describe("LoginForm", () => {
  it("renders the sign-in shell with Google, tabs and fields", () => {
    render(<LoginForm />);

    expect(
      screen.getByRole("heading", { name: /sign in to budgetiq/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Sign in" })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Create account" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Sign in" })
    ).toHaveLength(1);
  });

  it("switches to the create-account fields", () => {
    render(<LoginForm />);

    fireEvent.click(screen.getByRole("tab", { name: "Create account" }));

    expect(
      screen.getByRole("heading", { name: /create your budgetiq account/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create account" })
    ).toBeInTheDocument();
  });

  it("links to the password reset flow and enforces 12 characters on signup", () => {
    render(<LoginForm />);

    expect(
      screen.getByRole("link", { name: /forgot password/i })
    ).toHaveAttribute("href", "/forgot-password");

    fireEvent.click(screen.getByRole("tab", { name: "Create account" }));
    expect(screen.getByLabelText(/password/i)).toHaveAttribute(
      "minlength",
      "12"
    );
  });
});

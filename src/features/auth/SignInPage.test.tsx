import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { SignInPage } from "./SignInPage";

const signIn = vi.fn();

vi.mock("./AuthContext", () => ({
  useAuth: () => ({ session: null, signIn }),
}));

describe("SignInPage", () => {
  it("submits email and password through Supabase auth", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <SignInPage />
      </MemoryRouter>,
    );

    await user.type(
      screen.getByLabelText("Email address"),
      "owner@example.com",
    );
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signIn).toHaveBeenCalledWith("owner@example.com", "password123");
  });
});

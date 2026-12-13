import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { CreateBusinessDialog } from "./CreateBusinessDialog";

const createBusiness = vi.fn().mockResolvedValue({ id: "business-1" });

vi.mock("@/features/workspaces/TenantContext", () => ({
  useTenant: () => ({
    activeWorkspace: { id: "workspace-1", name: "Acme" },
    createBusiness,
  }),
}));

describe("CreateBusinessDialog", () => {
  it("creates an independent business under the active workspace", async () => {
    const user = userEvent.setup();
    render(<CreateBusinessDialog />);

    await user.click(screen.getByRole("button", { name: "Create business" }));
    await user.type(
      screen.getByLabelText("Legal business name"),
      "Acme Holdings Limited",
    );
    await user.type(screen.getByLabelText("Display name"), "Acme");
    await user.type(
      screen.getByLabelText("RC / registration number"),
      "RC123456",
    );

    const submitButton = screen
      .getByRole("dialog")
      .querySelector('button[type="submit"]');
    if (!submitButton) throw new Error("Submit button not found");
    await user.click(submitButton);

    expect(createBusiness).toHaveBeenCalledWith(
      expect.objectContaining({
        legal_name: "Acme Holdings Limited",
        display_name: "Acme",
        registration_number: "RC123456",
      }),
    );
  });
});

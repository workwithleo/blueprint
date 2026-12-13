import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { CreateWorkspaceDialog } from "./CreateWorkspaceDialog";

const createWorkspace = vi
  .fn()
  .mockResolvedValue({ id: "workspace-1", name: "Acme" });

vi.mock("./TenantContext", () => ({
  useTenant: () => ({ createWorkspace }),
}));

describe("CreateWorkspaceDialog", () => {
  it("creates a workspace with the submitted name", async () => {
    const user = userEvent.setup();
    render(<CreateWorkspaceDialog />);

    await user.click(screen.getByRole("button", { name: "Create workspace" }));
    await user.type(screen.getByLabelText("Workspace name"), "Acme Holdings");

    const submitButton = screen
      .getByRole("dialog")
      .querySelector('button[type="submit"]');
    if (!submitButton) throw new Error("Submit button not found");
    await user.click(submitButton);

    expect(createWorkspace).toHaveBeenCalledWith("Acme Holdings");
  });
});

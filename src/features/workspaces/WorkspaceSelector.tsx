import { useTenant } from "./TenantContext";
import { CreateWorkspaceDialog } from "./CreateWorkspaceDialog";

export function WorkspaceSelector() {
  const { workspaces, activeWorkspace, setActiveWorkspace } = useTenant();
  return (
    <div className="space-y-2">
      <label
        htmlFor="workspace"
        className="text-xs font-medium uppercase tracking-wide text-slate-500"
      >
        Workspace
      </label>
      {workspaces.length ? (
        <select
          id="workspace"
          className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
          value={activeWorkspace?.id ?? ""}
          onChange={(event) => setActiveWorkspace(event.target.value)}
        >
          {workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))}
        </select>
      ) : (
        <CreateWorkspaceDialog />
      )}
    </div>
  );
}

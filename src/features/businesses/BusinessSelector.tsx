import { useTenant } from "@/features/workspaces/TenantContext";
import { CreateBusinessDialog } from "./CreateBusinessDialog";

export function BusinessSelector() {
  const { businesses, activeBusiness, setActiveBusiness } = useTenant();
  return (
    <div className="space-y-2">
      <label
        htmlFor="business"
        className="text-xs font-medium uppercase tracking-wide text-slate-500"
      >
        Business
      </label>
      {businesses.length ? (
        <select
          id="business"
          className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
          value={activeBusiness?.id ?? ""}
          onChange={(event) => setActiveBusiness(event.target.value)}
        >
          {businesses.map((business) => (
            <option key={business.id} value={business.id}>
              {business.display_name}
            </option>
          ))}
        </select>
      ) : (
        <CreateBusinessDialog />
      )}
    </div>
  );
}

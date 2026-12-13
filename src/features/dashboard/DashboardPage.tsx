import { Building2, FileText } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTenant } from "@/features/workspaces/TenantContext";
import { CreateWorkspaceDialog } from "@/features/workspaces/CreateWorkspaceDialog";
import { CreateBusinessDialog } from "@/features/businesses/CreateBusinessDialog";

export function DashboardPage() {
  const { workspaces, businesses, activeWorkspace, activeBusiness } =
    useTenant();

  if (!workspaces.length) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Building2 className="h-6 w-6" />
            </div>
            <CardTitle>Create your first workspace</CardTitle>
            <CardDescription>
              Workspaces keep teams and businesses organised in one secure
              account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateWorkspaceDialog triggerLabel="Create your first workspace" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!businesses.length) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <Building2 className="h-6 w-6" />
            </div>
            <CardTitle>Add a business to {activeWorkspace?.name}</CardTitle>
            <CardDescription>
              Configure an independent business profile before creating
              documents.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateBusinessDialog triggerLabel="Create your first business" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">{activeWorkspace?.name}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-950">
          {activeBusiness?.display_name ?? "Dashboard"}
        </h1>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Invoice activity</CardDescription>
            <CardTitle>0</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-500">
            No invoices yet
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Draft invoices</CardDescription>
            <CardTitle>0</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-500">
            Ready for your first invoice
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Businesses</CardDescription>
            <CardTitle>{businesses.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-500">
            In the active workspace
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <FileText className="h-5 w-5" />
          </div>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>
            Invoice management will be introduced after the tenant foundation is
            verified.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

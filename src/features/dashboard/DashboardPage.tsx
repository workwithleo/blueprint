import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  FilePlus2,
  FileText,
  FlaskConical,
  Settings2,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTenant } from "@/features/workspaces/TenantContext";
import { CreateWorkspaceDialog } from "@/features/workspaces/CreateWorkspaceDialog";
import { CreateBusinessDialog } from "@/features/businesses/CreateBusinessDialog";

export function DashboardPage() {
  const { workspaces, businesses, activeWorkspace, activeBusiness } =
    useTenant();

  if (!workspaces.length) {
    return (
      <div className="grid min-h-[65vh] place-items-center px-2">
        <Card className="w-full max-w-lg overflow-hidden text-center shadow-sm">
          <div className="h-1.5 bg-emerald-700" />
          <CardHeader className="items-center pt-8">
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Building2 className="h-7 w-7" />
            </div>
            <CardTitle className="text-xl">
              Create your first workspace
            </CardTitle>
            <CardDescription className="max-w-sm text-center">
              Workspaces keep teams and businesses organised in one secure
              account.
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-8">
            <CreateWorkspaceDialog triggerLabel="Create workspace" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!businesses.length) {
    return (
      <div className="grid min-h-[65vh] place-items-center px-2">
        <Card className="w-full max-w-lg overflow-hidden text-center shadow-sm">
          <div className="h-1.5 bg-emerald-700" />
          <CardHeader className="items-center pt-8">
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Building2 className="h-7 w-7" />
            </div>
            <CardTitle className="text-xl">
              Add a business to {activeWorkspace?.name}
            </CardTitle>
            <CardDescription className="max-w-sm text-center">
              Configure an independent business profile before creating
              documents.
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-8">
            <CreateBusinessDialog triggerLabel="Create business" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const statCards = [
    {
      label: "Invoices",
      value: "0",
      detail: "No invoices yet",
      icon: FileText,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Draft invoices",
      value: "0",
      detail: "Ready to draft",
      icon: FilePlus2,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Businesses",
      value: String(businesses.length),
      detail: "In this workspace",
      icon: Building2,
      tone: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="mx-auto max-w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">
            {activeWorkspace?.name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            Good day, {activeBusiness?.display_name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here’s what’s happening with your business today.
          </p>
        </div>
        <NavLink to="/app/nrs-simulation">
          <Button variant="outline" className="gap-2 shadow-sm">
            <FlaskConical className="h-4 w-4" />
            Run NRS simulation
          </Button>
        </NavLink>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map(({ label, value, detail, icon: Icon, tone }) => (
          <Card key={label} className="border-slate-200/80 shadow-sm">
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                  {value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{detail}</p>
              </div>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,.55fr)]">
        <Card className="overflow-hidden border-slate-200/80 shadow-sm">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent invoices</CardTitle>
                <CardDescription>Your latest document activity</CardDescription>
              </div>
              <button className="flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-900">
                View all <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <FileText className="h-6 w-6" />
            </div>
            <p className="mt-4 font-medium text-slate-900">
              No invoices to show
            </p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              Complete your business setup, then create your first e-invoice.
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle>Setup progress</CardTitle>
            <CardDescription>Get ready to issue invoices</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <NavLink
              to="/app/operations"
              className="group flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
                <Check className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">
                  Business profile
                </p>
                <p className="text-xs text-slate-500">Configured</p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </NavLink>

            <NavLink
              to="/app/operations"
              className="group flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Settings2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">
                  Business operations
                </p>
                <p className="text-xs text-slate-500">
                  Customers, taxes and branches
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </NavLink>

            <NavLink
              to="/app/nrs-simulation"
              className="group flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">
                  Test NRS integration
                </p>
                <p className="text-xs text-slate-500">
                  Run a sample simulation
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </NavLink>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

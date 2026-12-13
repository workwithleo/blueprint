import {
  BarChart3,
  Building2,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Settings,
  Settings2,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { WorkspaceSelector } from "@/features/workspaces/WorkspaceSelector";
import { BusinessSelector } from "@/features/businesses/BusinessSelector";
import { CreateWorkspaceDialog } from "@/features/workspaces/CreateWorkspaceDialog";

export function AppLayout() {
  const { profile, user, signOut } = useAuth();

  const nav = [
    { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/app/invoices", label: "Invoices", icon: ReceiptText, end: false },
    { to: "/app/reports", label: "Reports", icon: BarChart3, end: false },
    {
      to: "/app/operations",
      label: "Business operations",
      icon: Settings2,
      end: false,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="mb-6 flex h-11 items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
            LE
          </div>
          <div>
            <p className="font-semibold">Link e-Invoice</p>
            <p className="text-xs text-slate-500">Tax-ready invoicing</p>
          </div>
        </div>
        <div className="space-y-4 rounded-lg border border-slate-200 p-3">
          <WorkspaceSelector />
          <BusinessSelector />
        </div>
        <nav className="mt-6 space-y-1">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium ${isActive ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-50"}`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-2">
          <CreateWorkspaceDialog />
          <button className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <Settings className="h-4 w-4" />
            Settings
          </button>
          <button
            onClick={() => void signOut()}
            className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
      <main className="md:pl-64">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <Building2 className="h-5 w-5 text-emerald-700" />
            <span className="font-semibold">Link e-Invoice</span>
          </div>
          <div className="ml-auto text-right">
            <p className="text-sm font-medium">
              {profile?.full_name ?? user?.email}
            </p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </header>
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

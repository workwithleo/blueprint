import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Settings,
  Settings2,
  FlaskConical,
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
      label: "Operations",
      icon: Settings2,
      end: false,
    },
    {
      to: "/app/nrs-simulation",
      label: "NRS",
      icon: FlaskConical,
      end: false,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white md:flex">
        <div className="flex h-18 items-center gap-3 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold text-white shadow-sm shadow-emerald-700/20">
            LE
          </div>
          <div>
            <p className="font-semibold tracking-tight">Link e-Invoice</p>
            <p className="text-xs text-slate-500">Tax-ready invoicing</p>
          </div>
        </div>

        <div className="mx-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-3">
          <WorkspaceSelector />
          <BusinessSelector />
        </div>

        <nav className="mt-5 space-y-1 px-3">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${isActive ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-1 border-t border-slate-100 p-3">
          <CreateWorkspaceDialog />
          <button className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <Settings className="h-[18px] w-[18px]" />
            Settings
          </button>
          <button
            onClick={() => void signOut()}
            className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Sign out
          </button>
        </div>
      </aside>

      <main className="md:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:h-18 md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
              LE
            </div>
            <span className="font-semibold tracking-tight">Link e-Invoice</span>
          </div>
          <div className="ml-auto flex items-center gap-3 text-right">
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-slate-900">
                {profile?.full_name ?? "Your account"}
              </p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800">
              {(profile?.full_name ?? user?.email ?? "U")
                .charAt(0)
                .toUpperCase()}
            </div>
          </div>
        </header>

        <div className="min-h-[calc(100vh-4rem)] p-4 pb-24 md:p-8 md:pb-8">
          <Outlet />
        </div>
      </main>

      <nav className="fixed inset-x-3 bottom-3 z-50 flex h-16 items-center justify-around rounded-2xl border border-slate-200 bg-white px-1 shadow-lg md:hidden">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium ${isActive ? "text-emerald-700" : "text-slate-500"}`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label === "Operations" ? "Ops" : label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
